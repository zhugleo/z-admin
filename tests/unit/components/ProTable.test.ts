/**
 * ProTable 组件测试：数据请求闭环 / 分页与排序（useTableState 联动）/
 * 查询区联动 / 多选 / 列映射（render/字典/插槽/显隐/多级表头）/ expose API。
 *
 * 网络隔离：request 由 vi.fn 注入；字典列经 dictLoader 单例走本地 mock（USE_MOCK）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Input, Page, Table } from 'view-ui-plus'
import ProTable from '@/components/ProTable'
import type { PageResult, ProFormSchema, TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const ROWS = [
  { id: 1, name: '订单一', amount: 100, status: 1 },
  { id: 2, name: '订单二', amount: 200, status: 0 },
  { id: 3, name: '订单三', amount: 300, status: 1 },
]

const BASE_COLUMNS: TableColumn[] = [
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' },
]

function makeRequest(list = ROWS, total = 30): ReturnType<typeof vi.fn> {
  return vi.fn().mockResolvedValue({ list, total } as PageResult)
}

async function mountTable(props: Record<string, unknown> = {}, slots?: Record<string, unknown>) {
  return mountWithPlugins(ProTable, { props, slots: slots as never })
}

beforeEach(() => {
  // 屏蔽 request 失败用例的错误日志输出
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ProTable 组件 - 数据请求闭环', () => {
  it('挂载即请求（immediate 默认 true）：参数含默认分页', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }))
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
  })

  it('request 结果渲染进表格，total 进分页器', async () => {
    const request = makeRequest(ROWS.slice(0, 2), 2)
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单二'))
    expect(wrapper.text()).not.toContain('订单三')
    const page = wrapper.findComponent(Page)
    expect(page.props('total')).toBe(2)
    expect(page.props('modelValue')).toBe(1)
    expect(page.props('pageSize')).toBe(10)
  })

  it('request 失败：清空数据与 total，不向外抛错', async () => {
    const request = vi.fn().mockRejectedValue(new Error('网络错误'))
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    await vi.waitFor(() => {
      const page = wrapper.findComponent(Page)
      expect(page.props('total')).toBe(0)
    })
    expect(wrapper.text()).not.toContain('订单一')
  })

  it('immediate=false：挂载不请求，reload 后请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, immediate: false })
    await Promise.resolve()
    expect(request).not.toHaveBeenCalled()
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  })

  it('pageSize / pageSizes 透传分页器', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      pageSize: 10,
      pageSizes: [5, 10, 20],
    })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ pageSize: 10 }))
    const page = wrapper.findComponent(Page)
    expect(page.props('pageSize')).toBe(10)
    expect(page.props('pageSizeOpts')).toEqual([5, 10, 20])
  })
})

describe('ProTable 组件 - 分页与排序', () => {
  it('Page on-change → page-change 事件并以新页码请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Page).vm.$emit('on-change', 2)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('page-change')?.[0]).toEqual([2, 10])
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
  })

  it('Page on-page-size-change → 页码重置为 1 并以新条数请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Page).vm.$emit('on-page-size-change', 50)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('page-change')?.[0]).toEqual([1, 50])
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 50 }))
  })

  it('sortable=custom 列：on-sort-change → sort-change 事件并以排序参数请求', async () => {
    const request = makeRequest()
    const columns: TableColumn[] = [{ key: 'amount', title: '金额', sortable: 'custom' }]
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Table).vm.$emit('on-sort-change', { key: 'amount', order: 'desc' })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('sort-change')?.[0]).toEqual(['amount', 'desc'])
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortField: 'amount', sortOrder: 'desc', page: 1 }),
    )
  })

  it('order=normal → sort-change 携带 false', async () => {
    const request = makeRequest()
    const columns: TableColumn[] = [{ key: 'amount', title: '金额', sortable: 'custom' }]
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Table).vm.$emit('on-sort-change', { key: 'amount', order: 'normal' })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('sort-change')?.[0]).toEqual(['amount', false])
  })

  it('非 custom 排序列：不重新请求也不发 sort-change', async () => {
    const request = makeRequest()
    const columns: TableColumn[] = [{ key: 'amount', title: '金额', sortable: true }]
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Table).vm.$emit('on-sort-change', { key: 'amount', order: 'desc' })
    await Promise.resolve()
    expect(request).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('sort-change')).toBeUndefined()
  })

  it('showPagination=false：不渲染分页器', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      showPagination: false,
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    expect(wrapper.findComponent(Page).exists()).toBe(false)
  })
})

describe('ProTable 组件 - 查询区联动', () => {
  const searchSchema: ProFormSchema[] = [
    { field: 'keyword', label: '关键字' },
    { field: 'status', label: '状态', component: 'select', options: [{ value: 1, label: '启用' }] },
  ]

  it('searchSchema 渲染内嵌 ProForm（inline + 隐藏默认操作区）', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      searchSchema,
      immediate: false,
    })
    expect(wrapper.findComponent(Table).exists()).toBe(true)
    // ProTable 提供 action 插槽：查询/重置按钮
    const texts = wrapper.findAll('button').map(b => b.text())
    expect(texts).toContain('查询')
    expect(texts).toContain('重置')
  })

  it('填写查询条件并点查询 → search 事件 + 请求参数携带表单值', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      searchSchema,
      immediate: false,
    })
    wrapper.findComponent(Input).vm.$emit('update:modelValue', '手机')
    await Promise.resolve()
    const searchBtn = wrapper.findAll('button').find(b => b.text() === '查询')
    await searchBtn!.trigger('click')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(wrapper.emitted('search')?.[0]).toEqual([{ keyword: '手机', status: undefined }])
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ page: 1, keyword: '手机' }))
  })

  it('点重置 → reset 事件 + 回到第 1 页重新请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      searchSchema,
      immediate: false,
    })
    // 先翻页制造非初始状态（immediate=false，此时尚未请求）
    wrapper.findComponent(Page).vm.$emit('on-change', 3)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    const resetBtn = wrapper.findAll('button').find(b => b.text() === '重置')
    await resetBtn!.trigger('click')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }))
  })
})

describe('ProTable 组件 - 多选', () => {
  it('selectable=true：注入 selection 列', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, selectable: true })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      type?: string
    }>
    expect(tableColumns[0]).toMatchObject({ type: 'selection' })
  })

  it('on-selection-change → selection-change 事件，getSelection 可取选中行', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, selectable: true })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    wrapper.findComponent(Table).vm.$emit('on-selection-change', [ROWS[0]])
    await Promise.resolve()
    expect(wrapper.emitted('selection-change')?.[0]).toEqual([[ROWS[0]]])
    const vm = wrapper.vm as unknown as { getSelection: () => unknown[] }
    expect(vm.getSelection()).toEqual([ROWS[0]])
  })

  it('clearSelection：清空选中', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, selectable: true })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    wrapper.findComponent(Table).vm.$emit('on-selection-change', [ROWS[0], ROWS[1]])
    await Promise.resolve()
    const vm = wrapper.vm as unknown as {
      clearSelection: () => void
      getSelection: () => unknown[]
    }
    vm.clearSelection()
    expect(vm.getSelection()).toEqual([])
  })

  it('row-click 事件透传', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    wrapper.findComponent(Table).vm.$emit('on-row-click', ROWS[0], 0)
    expect(wrapper.emitted('row-click')?.[0]).toEqual([ROWS[0], 0])
  })
})

describe('ProTable 组件 - 列映射', () => {
  it('render 列：单元格渲染 wrap 后的结果', async () => {
    const columns: TableColumn[] = [
      {
        key: 'amount',
        title: '金额',
        render: ({ row }) => `￥${String((row as { amount: number }).amount)}`,
      },
    ]
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(wrapper.text()).toContain('￥100'))
    expect(wrapper.findAll('.re-render-result').length).toBeGreaterThan(0)
  })

  it('字典列：未加载完成时回退渲染原始值', async () => {
    const columns: TableColumn[] = [{ key: 'status', title: '状态', dictCode: 'sys_status' }]
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns, request })
    // 字典异步未命中前 matchDictLabel 回退 String(value)：三行 status 依次为 1/0/1
    await vi.waitFor(() => expect(wrapper.find('.ivu-table-body').text()).toContain('1'))
    expect(wrapper.find('.ivu-table-body').findAll('.re-render-result')).toHaveLength(3)
  })

  it('cell-{key} 默认插槽：父组件提供时生效，作用域携带 row/column/index', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: [{ key: 'name', title: '名称' }], request, immediate: false },
      {
        'cell-name':
          '<template #cell-name="{ row, index }"><em>slot-{{ row.name }}-{{ index }}</em></template>',
      },
    )
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    await vi.waitFor(() => expect(wrapper.text()).toContain('slot-订单一-0'))
  })

  it('show=false 列：不进入 iView Table 列配置', async () => {
    const columns: TableColumn[] = [
      { key: 'name', title: '名称' },
      { key: 'amount', title: '金额', show: false },
    ]
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      key?: string
    }>
    expect(tableColumns.map(c => c.key)).toEqual(['name'])
  })

  it('header-{key} 表头插槽生效', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: [{ key: 'name', title: '名称' }], request, immediate: false },
      {
        'header-name': '<template #header-name>自定义表头</template>',
      },
    )
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    await vi.waitFor(() => expect(wrapper.text()).toContain('自定义表头'))
  })

  it('type=expand + expand 插槽：映射 expand 插槽', async () => {
    const columns: TableColumn[] = [{ type: 'expand', width: 50 }, ...BASE_COLUMNS]
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns, request, immediate: false },
      {
        expand:
          '<template #expand="{ row }"><span data-testid="expand-row">{{ row.name }}</span></template>',
      },
    )
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    // 展开列映射为 slot: 'expand' 传给 iView Table
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      slot?: string
      type?: string
    }>
    expect(tableColumns[0]).toMatchObject({ type: 'expand', slot: 'expand' })
  })

  it('多级表头：children 递归映射', async () => {
    const columns: TableColumn[] = [
      {
        key: 'group',
        title: '分组',
        children: [
          { key: 'name', title: '名称' },
          { key: 'amount', title: '金额' },
        ],
      },
    ]
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns, request })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      children?: unknown[]
    }>
    expect(tableColumns[0].children).toHaveLength(2)
  })

  it('border / height / loading 透传给 Table', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: BASE_COLUMNS,
      request,
      border: true,
      height: 400,
      loading: true,
    })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    const table = wrapper.findComponent(Table)
    expect(table.props('border')).toBe(true)
    expect(table.props('height')).toBe(400)
    expect(table.props('loading')).toBe(true)
  })
})

describe('ProTable 组件 - expose API', () => {
  it('reload(true)：emit refresh 并回到第 1 页请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    wrapper.findComponent(Page).vm.$emit('on-change', 3)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    await (wrapper.vm as unknown as { reload: (reset?: boolean) => Promise<void> }).reload(true)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(3))
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }))
  })

  it('setSearchParams(autoSearch=true)：合并进请求参数', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, immediate: false })
    const vm = wrapper.vm as unknown as {
      setSearchParams: (params: Record<string, unknown>, autoSearch?: boolean) => void
      getSearchParams: () => Record<string, unknown>
    }
    vm.setSearchParams({ shopId: 42 })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ page: 1, shopId: 42 }))
    expect(vm.getSearchParams()).toEqual({ shopId: 42 })
  })

  it('setSearchParams(autoSearch=false)：只记录参数不请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request, immediate: false })
    const vm = wrapper.vm as unknown as {
      setSearchParams: (params: Record<string, unknown>, autoSearch?: boolean) => void
    }
    vm.setSearchParams({ shopId: 7 }, false)
    await Promise.resolve()
    expect(request).not.toHaveBeenCalled()
  })

  it('columns（expose getter）：返回当前列配置副本', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({ columns: BASE_COLUMNS, request })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    const vm = wrapper.vm as unknown as { columns: TableColumn[] }
    expect(vm.columns.map(c => c.key)).toEqual(['name', 'amount'])
  })

  it('toolbar 插槽作用域携带 reload 与 columns', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: BASE_COLUMNS, request, immediate: false },
      {
        toolbar:
          '<template #toolbar="{ columns }"><span data-testid="toolbar-scope">{{ columns.length }}</span></template>',
      },
    )
    expect(wrapper.find('[data-testid="toolbar-scope"]').text()).toBe('2')
  })
})
