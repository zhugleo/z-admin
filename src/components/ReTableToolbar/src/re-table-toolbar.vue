<script setup lang="ts">
/**
 * ReTableToolbar —— 表格工具栏（组件 B / T7）。
 *
 * - 列显隐 + 列拖拽（设置面板内 HTML5 拖拽排序）；
 * - 密度（small / default / large，映射 iView Table size）；
 * - 刷新、全屏（@vueuse/core useFullscreen）；
 * - 列配置经 localStorage 持久化，刷新后保持（storageKey 存在时生效）。
 */
import { computed, onMounted, ref, watch } from 'vue'
import {
  Button,
  Dropdown,
  DropdownMenu,
  DropdownItem,
  Checkbox,
  Poptip,
  Icon,
  Tooltip,
} from 'view-ui-plus'
import { useFullscreen } from '@vueuse/core'
import type { TableColumn } from '@/types/components'
import type { ReTableToolbarProps, TableBarSnapshot, TableDensity } from './types'

defineOptions({ name: 'ReTableToolbar' })

const props = withDefaults(defineProps<ReTableToolbarProps>(), {
  columns: () => [],
  storageKey: '',
  size: 'default',
  title: '',
  showToolbar: true,
})

const emit = defineEmits<{
  (e: 'update:columns', columns: TableColumn[]): void
  (e: 'update:size', size: TableDensity): void
  (e: 'refresh'): void
}>()

/** 工具项开关：缺省全部开启，保持既有页面行为不变 */
const resolvedOptions = computed(() => ({
  reload: props.options?.reload !== false,
  density: props.options?.density !== false,
  setting: props.options?.setting !== false,
  fullscreen: props.options?.fullscreen !== false,
}))

const rootRef = ref<HTMLElement | null>(null)
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(rootRef)

/** 当前密度 */
const density = ref<TableDensity>(props.size)
const densityItems = ['small', 'default', 'large'] as const
watch(
  () => props.size,
  size => {
    density.value = size
  },
)

function handleDensity(size: TableDensity): void {
  density.value = size
  emit('update:size', size)
}

/** 参与列设置的普通列（无 key/title 的列不可管理，保持原位） */
function settingKeyOf(column: TableColumn, index: number): string {
  return String(column.key ?? column.title ?? `__col_${index}`)
}

const manageableColumns = computed(() =>
  props.columns
    .map((column, index) => ({ column, index, key: settingKeyOf(column, index) }))
    .filter(entry => (entry.column.type ?? 'normal') === 'normal'),
)

function isVisible(entry: { column: TableColumn }): boolean {
  return entry.column.show !== false
}

/** 显隐切换：copy-on-write 更新对应列的 show 标记 */
function toggleColumn(
  entry: { column: TableColumn; index: number; key: string },
  visible: boolean,
): void {
  const next = props.columns.map((column, index) =>
    index === entry.index ? { ...column, show: visible } : column,
  )
  emit('update:columns', next)
}

/** 全选 / 全不选 */
const allVisible = computed(() => manageableColumns.value.every(isVisible))

function toggleAllColumns(visible: boolean): void {
  const manageableIndexes = new Set(manageableColumns.value.map(entry => entry.index))
  const next = props.columns.map((column, index) =>
    manageableIndexes.has(index) ? { ...column, show: visible } : column,
  )
  emit('update:columns', next)
}

/** 列拖拽排序（设置面板内，仅重排普通列） */
const draggingKey = ref('')

function handleDragStart(entry: { key: string }): void {
  draggingKey.value = entry.key
}

function handleDrop(targetEntry: { index: number; key: string }): void {
  if (!draggingKey.value || draggingKey.value === targetEntry.key) return
  const keys = manageableColumns.value.map(entry => entry.key)
  const fromIndex = keys.indexOf(draggingKey.value)
  const toIndex = keys.indexOf(targetEntry.key)
  if (fromIndex < 0 || toIndex < 0) return
  keys.splice(toIndex, 0, ...keys.splice(fromIndex, 1))

  // 按新顺序重建普通列，其余列（selection/index/expand 等）保持原位
  const orderedNormal = keys
    .map(key => props.columns[manageableColumns.value.find(e => e.key === key)!.index])
    .filter(column => column !== undefined)
  let normalCursor = 0
  const next = props.columns.map(column => {
    if ((column.type ?? 'normal') === 'normal') {
      const replaced = orderedNormal[normalCursor]
      normalCursor += 1
      return replaced ?? column
    }
    return column
  })
  draggingKey.value = ''
  emit('update:columns', next)
}

/** 重置列设置（恢复 props.columns 原始状态并清空持久化） */
function resetColumns(): void {
  if (props.storageKey && typeof localStorage !== 'undefined') {
    localStorage.removeItem(snapshotKey.value)
  }
  emit('update:columns', [...props.columns])
}

defineExpose({ resetColumns })

/* ------------------------- localStorage 持久化 ------------------------- */

const snapshotKey = computed(() => `re-table-bar:${props.storageKey}`)
let applyingSnapshot = false

function saveSnapshot(): void {
  if (!props.storageKey || typeof localStorage === 'undefined' || applyingSnapshot) return
  const snapshot: TableBarSnapshot = {
    order: manageableColumns.value.filter(entry => isVisible(entry)).map(entry => entry.key),
    hidden: manageableColumns.value.filter(entry => !isVisible(entry)).map(entry => entry.key),
    size: density.value,
  }
  localStorage.setItem(snapshotKey.value, JSON.stringify(snapshot))
}

watch(
  () => [props.columns, density.value] as const,
  () => saveSnapshot(),
  { deep: true },
)

/** 挂载时应用持久化快照：排序 + 显隐 + 密度 */
onMounted(() => {
  if (!props.storageKey || typeof localStorage === 'undefined') return
  const raw = localStorage.getItem(snapshotKey.value)
  if (!raw) return
  let snapshot: TableBarSnapshot | null = null
  try {
    snapshot = JSON.parse(raw) as TableBarSnapshot
  } catch {
    return
  }
  if (!snapshot) return

  applyingSnapshot = true
  const keyToIndex = new Map(
    props.columns.map((column, index) => [settingKeyOf(column, index), index] as const),
  )
  // 1. 隐藏列
  let next = props.columns.map((column, index) => {
    const key = settingKeyOf(column, index)
    return snapshot!.hidden.includes(key) ? { ...column, show: false } : column
  })
  // 2. 按快照顺序重排普通列（快照缺失的列保持相对顺序排在末尾）
  const orderedIndexes: number[] = []
  for (const key of snapshot.order) {
    const index = keyToIndex.get(key)
    if (index !== undefined) orderedIndexes.push(index)
  }
  const remainingNormal = next
    .map((column, index) => ({ column, index }))
    .filter(
      entry =>
        (entry.column.type ?? 'normal') === 'normal' && !orderedIndexes.includes(entry.index),
    )
    .map(entry => entry.index)
  const finalIndexes = [...orderedIndexes, ...remainingNormal].filter(
    index => (next[index]?.type ?? 'normal') === 'normal',
  )
  let cursor = 0
  next = next.map(column => {
    if ((column.type ?? 'normal') === 'normal') {
      const target = next[finalIndexes[cursor]]
      cursor += 1
      return target ?? column
    }
    return column
  })
  emit('update:columns', next)
  applyingSnapshot = false

  // 3. 密度
  if (snapshot.size && snapshot.size !== density.value) {
    density.value = snapshot.size
    emit('update:size', snapshot.size)
  }
})
</script>

<template>
  <!-- 列表页统一容器（rules/DESIGN.md §3.5 背景分层 + §4.8 内容分组）：
       标题 / 筛选 / 操作区 / 表格 / 分页同属一个内容区块，用一层容器包住，
       否则表格白底直接压页面灰底，中间出现一条硬边，页面也没有分组层级。
       圆角 8px + 轻量阴影，与 iView Card（§2.3 / §2.4）保持同一套视觉；
       具体样式见根节点上的 Tailwind 工具类。 -->
  <div ref="rootRef" class="re-table-toolbar rounded-lg bg-bg-container p-4 shadow-card">
    <!-- 查询区：参考 Ant Design ProTable，置于工具栏与表格之上 -->
    <div
      v-if="$slots.search"
      class="re-table-toolbar__search mb-3 rounded-md border border-border-light p-3"
    >
      <slot name="search" />
    </div>

    <div
      v-if="showToolbar"
      class="re-table-toolbar__toolbar mb-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div class="re-table-toolbar__left flex items-center gap-2">
        <span v-if="title" class="re-table-toolbar__title text-base font-semibold">{{
          title
        }}</span>
        <slot name="toolbar-left" />
      </div>
      <div class="re-table-toolbar__right flex items-center gap-2">
        <slot name="toolbar" />

        <Tooltip v-if="resolvedOptions.reload" content="刷新" transfer>
          <Button icon="ios-refresh" @click="emit('refresh')" />
        </Tooltip>

        <Dropdown
          v-if="resolvedOptions.density"
          trigger="click"
          placement="bottom-end"
          @on-click="size => handleDensity(size as TableDensity)"
        >
          <Button icon="ios-settings" />
          <template #list>
            <DropdownMenu>
              <DropdownItem
                v-for="item in densityItems"
                :key="item"
                :selected="density === item"
                :name="item"
              >
                {{ item === 'small' ? '紧凑' : item === 'default' ? '默认' : '宽松' }}
              </DropdownItem>
            </DropdownMenu>
          </template>
        </Dropdown>

        <Poptip
          v-if="resolvedOptions.setting"
          trigger="click"
          placement="bottom-end"
          width="260"
          transfer
        >
          <Button icon="ios-list" />
          <template #content>
            <div class="re-table-toolbar__settings">
              <div
                class="re-table-toolbar__settings-header mb-2 flex items-center justify-between border-b border-border-light pb-2"
              >
                <Checkbox :model-value="allVisible" @on-change="v => toggleAllColumns(Boolean(v))"
                  >列显示</Checkbox
                >
                <Button type="text" size="small" @click="resetColumns">重置</Button>
              </div>
              <ul
                class="re-table-toolbar__settings-list m-0 max-h-70 list-none overflow-y-auto p-0"
              >
                <li
                  v-for="entry in manageableColumns"
                  :key="entry.key"
                  class="re-table-toolbar__settings-item flex cursor-move items-center gap-1 py-1"
                  draggable="true"
                  @dragstart="handleDragStart(entry)"
                  @dragover.prevent
                  @drop="handleDrop(entry)"
                >
                  <Icon type="ios-menu" class="re-table-toolbar__drag-icon text-text-secondary" />
                  <Checkbox
                    :model-value="isVisible(entry)"
                    :disabled="entry.column.hideDisabled"
                    @on-change="v => toggleColumn(entry, Boolean(v))"
                  >
                    {{ entry.column.title ?? entry.key }}
                  </Checkbox>
                </li>
              </ul>
            </div>
          </template>
        </Poptip>

        <Tooltip
          v-if="resolvedOptions.fullscreen"
          :content="isFullscreen ? '退出全屏' : '全屏'"
          transfer
        >
          <Button
            :icon="isFullscreen ? 'ios-contract' : 'ios-expand'"
            @click="toggleFullscreen()"
          />
        </Tooltip>
      </div>
    </div>
    <div class="re-table-toolbar__content min-w-0">
      <slot />
    </div>
  </div>
</template>
