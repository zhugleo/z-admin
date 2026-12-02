<script setup lang="ts">
/**
 * ProTable —— 高级表格（组件 B / T8）。
 *
 * 组合 view-ui-plus 的 Table + Page + ProForm（栅格查询）+ ReTableToolbar（工具栏）。
 * request 属性适配 HttpClient：入参 TableRequestParams（分页 + 排序 + 查询表单），
 * 返回 PageResult（{ list, total }）。查询 / 重置 / 分页 / 服务端排序 / 多选闭环。
 *
 * 列插槽解析优先级（docs/guide/contract.md §4.1）：
 * column.render > 具名 column.slot > cell-{key} > 默认文本渲染；
 * column.dictCode 配置后自动加载字典并渲染 label。
 */
import { useElementSize } from '@vueuse/core'
import { computed, h, onMounted, ref, useSlots, watch } from 'vue'
import { Table, Page, Button } from 'view-ui-plus'
import ReTableToolbar from '@/components/ReTableToolbar'
import ProForm from '@/components/ProForm'
import ReIcon from '@/components/ReIcon'
import { useTableState } from '@/components/shared/useTableState'
import { loadDictItems, matchDictLabel } from '@/components/shared/dictLoader'
import { wrapRenderResult } from '@/components/shared/renderContent'
import type { PageResult, TableColumn, TableRequestParams } from '@/types/components'
import type {
  ProTableProps,
  ProTableSearchSlotProps,
  ProTableSortPayload,
  ProTableInstance,
} from './types'

defineOptions({ name: 'ProTable' })

const props = withDefaults(defineProps<ProTableProps>(), {
  searchSchema: () => [],
  immediate: true,
  rowKey: 'id',
  pageSize: 10,
  pageSizes: () => [10, 15, 20, 25, 30],
  showPagination: true,
  showToolbar: true,
  selectable: false,
  loading: false,
  height: undefined,
  border: false,
  title: '',
  storageKey: '',
  searchConfig: () => ({}),
  toolbarOptions: () => ({}),
  showSelectionAlert: true,
})

const emit = defineEmits<{
  (e: 'search', params: Record<string, unknown>): void
  (e: 'reset'): void
  (e: 'refresh'): void
  (e: 'selection-change', selection: Record<string, unknown>[]): void
  (e: 'page-change', page: number, pageSize: number): void
  (e: 'sort-change', field: string, order: 'asc' | 'desc' | false): void
  (e: 'row-click', row: Record<string, unknown>, index?: number): void
}>()

const slots = useSlots()

/** 表格状态复用 P2 冻结的 useTableState */
const tableState = useTableState({ defaultPageSize: props.pageSize })
const data = ref<Record<string, unknown>[]>([])
const innerLoading = ref(false)
const isLoading = computed(() => props.loading || innerLoading.value)

/** 查询表单模型（由内嵌 ProForm 维护并同步） */
const searchModel = ref<Record<string, unknown>>({})
/** 外部注入的附加查询参数（setSearchParams） */
const extraParams = ref<Record<string, unknown>>({})

/** 列配置工作副本（ReTableToolbar 显隐/排序经 v-model 回写） */
const workingColumns = ref<TableColumn[]>([...props.columns])
watch(
  () => props.columns,
  columns => {
    workingColumns.value = [...columns]
  },
)

const densitySize = ref<'small' | 'default' | 'large'>('default')

/** 插槽式与配置式二选一：插槽存在时接管查询区，schema 仍可留作配置参考但不渲染 */
const hasSearch = computed(() => props.searchSchema.length > 0 || !!slots.search)

/* ------------------------------ 查询折叠 ------------------------------ */

const SEARCH_GUTTER = 16
const searchAreaRef = ref<HTMLElement | null>(null)
const { width: measuredSearchWidth } = useElementSize(searchAreaRef)

const resolvedSearchConfig = computed(() => ({
  collapsedRows: props.searchConfig.collapsedRows,
  span: props.searchConfig.span,
  minFieldWidth: props.searchConfig.minFieldWidth ?? 320,
  showHiddenNum: props.searchConfig.showHiddenNum ?? true,
  searchText: props.searchConfig.searchText ?? '查询',
  resetText: props.searchConfig.resetText ?? '重置',
  labelPosition: props.searchConfig.labelPosition ?? 'top',
  // iView 的 label-width 会同时写到标签宽度和控件 margin-left；top 布局若再给
  // 固定宽度，每个控件都会被无意义地右缩进一截。top 交给 iView 的 label-top
  // 样式自适应，left 才需要固定宽度（传 0 会让标签宽度塌陷、文字竖排）。
  labelWidth:
    props.searchConfig.labelWidth ??
    ((props.searchConfig.labelPosition ?? 'top') === 'top' ? undefined : 80),
}))

/** 查询区可用宽度：jsdom / SSR 首帧没有测量值时回退到窗口宽度 */
const searchAvailableWidth = computed(() =>
  measuredSearchWidth.value > 0
    ? measuredSearchWidth.value
    : typeof window === 'undefined'
      ? 960
      : Math.max(320, window.innerWidth - 64),
)

/** 一行能放下的查询项数。显式 span 优先，否则按实测宽度自动排布 */
const searchColumns = computed(() => {
  const span = resolvedSearchConfig.value.span
  if (span && span > 0) return Math.max(1, Math.floor(24 / span))
  return Math.max(
    1,
    Math.floor(
      (searchAvailableWidth.value + SEARCH_GUTTER) /
        (resolvedSearchConfig.value.minFieldWidth + SEARCH_GUTTER),
    ),
  )
})
const searchColSpan = computed(() => Math.max(1, Math.floor(24 / searchColumns.value)))

/** 折叠时保留一行；显式 collapsedRows 可覆盖自动计算 */
const effectiveCollapsedRows = computed(
  () => resolvedSearchConfig.value.collapsedRows ?? searchColumns.value,
)

const searchCollapsed = ref(props.searchConfig.defaultCollapsed ?? false)
watch(
  () => props.searchConfig.defaultCollapsed,
  collapsed => {
    searchCollapsed.value = collapsed ?? false
  },
)

/** 超过保留行数的字段：折叠后不渲染，但仍保留已填值 */
const canCollapseSearch = computed(() => props.searchSchema.length > effectiveCollapsedRows.value)
const hiddenFieldCount = computed(() =>
  searchCollapsed.value ? Math.max(0, props.searchSchema.length - effectiveCollapsedRows.value) : 0,
)

/** 折叠时把尾部字段标记为 hidden，交回 ProForm 处理显隐与校验 */
const visibleSearchSchema = computed(() =>
  props.searchSchema.map((field, index) =>
    searchCollapsed.value && index >= effectiveCollapsedRows.value
      ? { ...field, hidden: true as const }
      : field,
  ),
)

/** 操作区放在最后一行剩余栅格里；最后一行已满时独占一行 */
const visibleSearchFieldCount = computed(
  () => visibleSearchSchema.value.filter(field => !field.hidden).length,
)
const searchActionSpan = computed(() => {
  const remainder = visibleSearchFieldCount.value % searchColumns.value
  return remainder === 0 ? 24 : Math.max(1, 24 - remainder * searchColSpan.value)
})

function toggleSearchCollapsed(): void {
  searchCollapsed.value = !searchCollapsed.value
}

/* --------------------------- 数据请求闭环 --------------------------- */

function buildRequestParams(): TableRequestParams {
  const { requestParams } = tableState
  const base: TableRequestParams = {
    page: requestParams.value.page,
    pageSize: requestParams.value.pageSize,
  }
  if (requestParams.value.sortField) {
    base.sortField = requestParams.value.sortField
    base.sortOrder = requestParams.value.sortOrder
  }
  return {
    ...base,
    ...searchModel.value,
    ...extraParams.value,
  }
}

async function loadData(): Promise<void> {
  innerLoading.value = true
  try {
    const result: PageResult = await props.request(buildRequestParams())
    data.value = result.list
    tableState.setTotal(result.total)
  } catch (error) {
    console.error('[ProTable] 数据请求失败', error)
    data.value = []
    tableState.setTotal(0)
  } finally {
    innerLoading.value = false
  }
}

/** 暴露命令式 API：reload（见 defineExpose） */
async function reload(resetPage = false): Promise<void> {
  if (resetPage) tableState.setPage(1)
  emit('refresh')
  await loadData()
}

onMounted(() => {
  if (props.immediate) void loadData()
})

/* ------------------------------ 查询区 ------------------------------ */

async function handleSearch(payload: Record<string, unknown>): Promise<void> {
  // ProForm.submit 只提交 visibleFields；折叠隐藏的字段值必须从模型里带回来，
  // 否则用户先填了低频条件、再折叠，点查询时条件会静默丢失。
  const merged = { ...searchModel.value, ...payload }
  searchModel.value = merged
  emit('search', merged)
  await reload(true)
}

function handleSearchReset(): void {
  searchModel.value = {}
  tableState.reset()
  emit('reset')
  void loadData()
}

/** 自定义查询区写字段：整体替换对象，slot props 的 model 会同步更新 */
function setSearchField(field: string, value: unknown): void {
  searchModel.value = { ...searchModel.value, [field]: value }
}

/** 插槽暴露的查询入口，复用默认查询的合并与事件语义 */
function submitSearch(params: Record<string, unknown> = {}): Promise<void> {
  return handleSearch(params)
}

const searchSlotProps = computed<ProTableSearchSlotProps>(() => ({
  model: searchModel.value,
  collapsed: searchCollapsed.value,
  hiddenFieldCount: hiddenFieldCount.value,
  searchText: resolvedSearchConfig.value.searchText,
  resetText: resolvedSearchConfig.value.resetText,
  setField: setSearchField,
  setSearchParams,
  submit: submitSearch,
  reset: handleSearchReset,
  reload,
  toggleCollapsed: toggleSearchCollapsed,
}))

/* ------------------------------ 分页排序 ------------------------------ */

function handlePageChange(page: number): void {
  tableState.setPage(page)
  emit('page-change', page, tableState.pageSize.value)
  void loadData()
}

function handlePageSizeChange(pageSize: number): void {
  tableState.setPageSize(pageSize)
  emit('page-change', 1, pageSize)
  void loadData()
}

function handleSortChange(payload: ProTableSortPayload): void {
  // 仅服务端排序（sortable === 'custom'）重新请求；客户端排序由 iView 内部处理
  const column = workingColumns.value.find(col => col.key === payload.key)
  if (column?.sortable !== 'custom') return
  const order = payload.order === 'normal' ? false : payload.order
  tableState.setSort(payload.key, order)
  emit('sort-change', payload.key, order)
  void loadData()
}

/* ------------------------------ 多选行 ------------------------------ */

const tableRef = ref<{ selectAll: (status: boolean) => void } | null>(null)

function handleSelectionChange(selection: Record<string, unknown>[]): void {
  tableState.setSelection(selection)
  emit('selection-change', selection)
}

function handleRowClick(row: Record<string, unknown>, index?: number): void {
  emit('row-click', row, index)
}

function clearSelection(): void {
  tableRef.value?.selectAll(false)
  tableState.setSelection([])
}

/* --------------------------- iView 列适配 --------------------------- */

/** 可见的普通列（show === false 的列不渲染） */
const visibleColumns = computed(() =>
  workingColumns.value.filter(
    column => (column.type ?? 'normal') !== 'normal' || column.show !== false,
  ),
)

/** 单元格自定义插槽解析：column.slot > cell-{key}，且父组件必须实际提供 */
function resolveCellSlot(column: TableColumn): string | null {
  if (column.render || column.dictCode) return null
  const name = column.slot ?? `cell-${column.key ?? ''}`
  if (!name || name === 'cell-') return null
  return slots[name] ? name : null
}

/** 需要注册到 iView Table 的动态插槽清单 */
const slotColumns = computed(() =>
  visibleColumns.value
    .filter(column => (column.type ?? 'normal') === 'normal')
    .map(column => ({ column, slotName: resolveCellSlot(column) }))
    .filter((entry): entry is { column: TableColumn; slotName: string } => entry.slotName !== null),
)

/** TableColumn → iView 列配置（含 render / slot / 字典 / 多级表头递归） */
function mapColumn(column: TableColumn): Record<string, unknown> {
  const mapped: Record<string, unknown> = { ...column }

  if (column.type === 'expand' && slots.expand) {
    mapped.slot = 'expand'
    return mapped
  }
  if ((column.type ?? 'normal') !== 'normal') return mapped

  // 优先级：render > 字典渲染 > slot > 默认文本
  if (column.render) {
    const render = column.render
    mapped.render = (_h: unknown, params: { row: Record<string, unknown>; index: number }) =>
      wrapRenderResult(render({ row: params.row, column, index: params.index }))
  } else if (column.dictCode && column.key) {
    const dictCode = column.dictCode
    const key = column.key
    loadDictItems(dictCode)
    // 与普通 render 分支一致经 wrapRenderResult 归一化：iView Table 约定返回单个 VNode，
    // 裸 h('span') 在其内部单元格渲染管道中会中断整表渲染
    mapped.render = (_h: unknown, params: { row: Record<string, unknown> }) =>
      wrapRenderResult(h('span', matchDictLabel(dictCode, params.row[key])))
  } else {
    const slotName = resolveCellSlot(column)
    if (slotName) mapped.slot = slotName
  }

  // 自定义表头
  const headerName = column.headerSlot ?? `header-${column.key ?? ''}`
  const headerSlotFn = column.headerSlot ? slots[column.headerSlot] : slots[headerName]
  if (headerSlotFn) {
    mapped.renderHeader = (_h: unknown, params: { index: number }) =>
      headerSlotFn({ column, index: params.index })
  }

  // 多级表头
  if (column.children?.length) {
    mapped.children = column.children.map(mapColumn)
  }
  return mapped
}

const iviewColumns = computed<Record<string, unknown>[]>(() => {
  const columns: Record<string, unknown>[] = []
  if (props.selectable) {
    columns.push({ type: 'selection', width: 60, align: 'center' })
  }
  for (const column of visibleColumns.value) {
    columns.push(mapColumn(column))
  }
  return columns
})

/** 外部注入查询参数：与显式查询分开存放，避免覆盖表单模型 */
function setSearchParams(params: Record<string, unknown>, autoSearch = true): void {
  extraParams.value = { ...params }
  if (autoSearch) void reload(true)
}

/* --------------------------- 命令式 API --------------------------- */

defineExpose({
  reload,
  setSearchParams,
  getSearchParams: (): Record<string, unknown> => ({
    ...searchModel.value,
    ...extraParams.value,
  }),
  clearSelection,
  getSelection: () => [...(tableState.selection.value as Record<string, unknown>[])],
  get columns(): TableColumn[] {
    return workingColumns.value
  },
} satisfies ProTableInstance)
</script>

<template>
  <ReTableToolbar
    v-model:columns="workingColumns"
    v-model:size="densitySize"
    :show-toolbar="showToolbar"
    :storage-key="storageKey"
    :title="title"
    :options="toolbarOptions"
    @refresh="reload(false)"
  >
    <template v-if="$slots.toolbar" #toolbar>
      <slot name="toolbar" :reload="reload" :columns="workingColumns" />
    </template>

    <!-- 查询区：插槽优先，缺省走 schema 驱动的 ProForm -->
    <template v-if="hasSearch" #search>
      <div ref="searchAreaRef" class="re-pro-table__search-area">
        <slot v-if="slots.search" name="search" v-bind="searchSlotProps" />
        <ProForm
          v-else
          hide-action
          action-in-row
          :schema="visibleSearchSchema"
          :span="searchColSpan"
          :action-span="searchActionSpan"
          :label-width="resolvedSearchConfig.labelWidth"
          :label-position="resolvedSearchConfig.labelPosition"
          :model-value="searchModel"
          @update:model-value="searchModel = $event"
          @submit="handleSearch"
          @reset="handleSearchReset"
        >
          <template #action="{ submit, reset, loading: formLoading }">
            <div class="flex h-full flex-wrap items-end justify-end gap-2">
              <Button @click="reset">{{ resolvedSearchConfig.resetText }}</Button>
              <Button type="primary" :loading="formLoading" @click="submit">{{
                resolvedSearchConfig.searchText
              }}</Button>
              <Button
                v-if="canCollapseSearch"
                type="text"
                class="inline-flex items-center gap-1"
                @click="toggleSearchCollapsed"
              >
                {{ searchCollapsed ? '展开' : '收起'
                }}<template v-if="hiddenFieldCount > 0 && resolvedSearchConfig.showHiddenNum"
                  >（{{ hiddenFieldCount }}）</template
                >
                <ReIcon
                  :icon="searchCollapsed ? 'ivu/ios-arrow-down' : 'ivu/ios-arrow-up'"
                  :size="14"
                />
              </Button>
            </div>
          </template>
        </ProForm>
      </div>
    </template>

    <!-- 选择提示条：已选数量 / 清空 / 批量操作 -->
    <div
      v-if="selectable && showSelectionAlert"
      class="re-pro-table__alert mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-light bg-bg-hover px-3 py-2"
    >
      <slot
        name="selection-alert"
        :selection="tableState.selection.value"
        :clear-selection="clearSelection"
      >
        <span class="text-text-secondary">已选择 {{ tableState.selection.value.length }} 项</span>
      </slot>
      <div class="flex items-center gap-2">
        <slot
          name="selection-alert-actions"
          :selection="tableState.selection.value"
          :clear-selection="clearSelection"
        />
        <Button type="text" size="small" @click="clearSelection">清空</Button>
      </div>
    </div>

    <!-- 表格上方扩展区（tableExtraRender 等价） -->
    <slot />

    <Table
      ref="tableRef"
      :columns="iviewColumns"
      :data="data"
      :loading="isLoading"
      :size="densitySize"
      :height="height"
      :border="border"
      :row-key="rowKey"
      @on-selection-change="handleSelectionChange"
      @on-sort-change="handleSortChange"
      @on-row-click="handleRowClick"
    >
      <template
        v-for="entry in slotColumns"
        :key="entry.slotName"
        #[entry.slotName]="{ row, index }"
      >
        <slot :name="entry.slotName" :row="row" :column="entry.column" :index="index" />
      </template>
      <template v-if="$slots.expand" #expand="{ row, index }">
        <slot name="expand" :row="row" :index="index" />
      </template>
    </Table>

    <!-- 分页器 -->
    <div
      v-if="showPagination"
      class="re-pro-table__pagination mt-3 flex justify-end border-t border-border-light pt-3"
    >
      <Page
        :model-value="tableState.page.value"
        :total="tableState.total.value"
        :page-size="tableState.pageSize.value"
        :page-size-opts="pageSizes"
        show-total
        show-elevator
        show-sizer
        transfer
        @on-change="handlePageChange"
        @on-page-size-change="handlePageSizeChange"
      />
    </div>

    <!-- 表格底部扩展区 -->
    <slot name="footer" />
  </ReTableToolbar>
</template>
