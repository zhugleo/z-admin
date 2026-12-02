/**
 * ProTable 布局改造测试：查询折叠 / 隐藏字段值保留 / 选择提示条 / 工具项开关。
 * 只断言用户可见行为与组件入参，不依赖内部实现细节。
 */
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, Dropdown, Input, Page, Poptip, Table, Tooltip } from 'view-ui-plus'
import { defineComponent, h, type Component } from 'vue'
import ProTable from '@/components/ProTable'
import type { PageResult, ProFormSchema, TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const ROWS = [
  { id: 1, name: '订单一', amount: 100 },
  { id: 2, name: '订单二', amount: 200 },
]

const COLUMNS: TableColumn[] = [
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' },
]

function makeRequest(): ReturnType<typeof vi.fn> {
  return vi.fn().mockResolvedValue({ list: ROWS, total: 2 } as PageResult)
}

function mountTable(props: Record<string, unknown> = {}, slots?: Record<string, Component>) {
  return mountWithPlugins(ProTable, { props, slots: slots as never })
}

function findButton(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find(button => button.text() === text)
}

function setWindowWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width, writable: true })
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  setWindowWidth(1024)
  vi.restoreAllMocks()
})

describe('ProTable 布局 - 查询折叠', () => {
  const schema: ProFormSchema[] = [
    { field: 'keyword', label: '关键字' },
    { field: 'status', label: '状态' },
    { field: 'dept', label: '部门' },
    { field: 'createdAt', label: '创建时间' },
  ]

  it('defaultCollapsed + collapsedRows：只渲染前 N 个字段，按钮显示隐藏项数量', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema,
      searchConfig: { defaultCollapsed: true, collapsedRows: 2 },
      immediate: false,
    })
    const form = wrapper.findComponent({ name: 'ProForm' })
    const formSchema = form.props('schema') as ProFormSchema[]
    expect(formSchema.map(field => field.hidden === true)).toEqual([false, false, true, true])
    expect(wrapper.findAllComponents(Input)).toHaveLength(2)
    expect(wrapper.text()).toContain('展开（2）')
  })

  it('点展开后渲染全部字段，按钮变为收起', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema,
      searchConfig: { defaultCollapsed: true, collapsedRows: 2 },
      immediate: false,
    })
    await findButton(wrapper, '展开（2）')!.trigger('click')
    const form = wrapper.findComponent({ name: 'ProForm' })
    expect((form.props('schema') as ProFormSchema[]).map(field => field.field)).toEqual([
      'keyword',
      'status',
      'dept',
      'createdAt',
    ])
    expect(wrapper.text()).toContain('收起')
  })

  it('showHiddenNum=false：折叠按钮不显示隐藏数量', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema,
      searchConfig: { defaultCollapsed: true, collapsedRows: 2, showHiddenNum: false },
      immediate: false,
    })
    expect(wrapper.text()).toContain('展开')
    expect(wrapper.text()).not.toContain('展开（2）')
  })

  it('searchText / resetText / labelWidth 覆盖默认值', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema.slice(0, 2),
      searchConfig: { searchText: '筛选', resetText: '清空', labelWidth: 80 },
      immediate: false,
    })
    expect(wrapper.text()).toContain('筛选')
    expect(wrapper.text()).toContain('清空')
    const form = wrapper.findComponent({ name: 'ProForm' })
    expect(form.props('labelWidth')).toBe(80)
    expect(form.props('labelPosition')).toBe('top')
    // 字段数未超过 collapsedRows，不渲染折叠按钮
    expect(wrapper.text()).not.toContain('收起')
  })

  it('未传 collapsedRows：按可用宽度自动决定折叠后保留的字段数', async () => {
    const wideSchema = Array.from({ length: 6 }, (_, index) => ({
      field: `field${index}`,
      label: `字段${index}`,
    }))
    setWindowWidth(1200)
    const { wrapper: wide } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: wideSchema,
      searchConfig: { defaultCollapsed: true, minFieldWidth: 320 },
      immediate: false,
    })
    expect(wide.text()).toContain('展开（3）')

    setWindowWidth(700)
    const { wrapper: narrow } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: wideSchema,
      searchConfig: { defaultCollapsed: true, minFieldWidth: 320 },
      immediate: false,
    })
    expect(narrow.text()).toContain('展开（5）')
  })

  it('span 显式指定栅格时，一行保留的字段数跟随 span', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: Array.from({ length: 6 }, (_, index) => ({
        field: `field${index}`,
        label: `字段${index}`,
      })),
      searchConfig: { defaultCollapsed: true, span: 12 },
      immediate: false,
    })
    expect(wrapper.findComponent({ name: 'ProForm' }).props('span')).toBe(12)
    expect(wrapper.text()).toContain('展开（4）')
  })

  it('最后一行未占满时，操作区占据剩余栅格并右对齐', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema.slice(0, 3),
      immediate: false,
    })
    // 默认两列，3 个字段后剩半行
    expect(wrapper.findComponent({ name: 'ProForm' }).props('actionSpan')).toBe(12)
  })

  it('labelPosition=left：查询表单标签改为同行', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema.slice(0, 2),
      searchConfig: { labelPosition: 'left' },
      immediate: false,
    })
    const form = wrapper.findComponent({ name: 'ProForm' })
    expect(form.props('labelPosition')).toBe('left')
    // 同行标签才需要固定宽度；top 标签不能缩进控件（见下一条）
    expect(form.props('labelWidth')).toBe(80)
  })

  it('top 标签不传固定宽度，避免控件被 iView 右缩进一列', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema.slice(0, 2),
      immediate: false,
    })
    const form = wrapper.findComponent({ name: 'ProForm' })
    expect(form.props('labelPosition')).toBe('top')
    // 'auto' 是 ProForm 的默认值，由它在 Form 边界转成 undefined，不产生 80px 缩进
    expect(form.props('labelWidth')).toBe('auto')
  })

  it('defaultCollapsed 变化：折叠态跟随 prop 更新', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      searchSchema: schema,
      searchConfig: { defaultCollapsed: false, collapsedRows: 2 },
      immediate: false,
    })
    expect(wrapper.text()).toContain('收起')
    await wrapper.setProps({ searchConfig: { defaultCollapsed: true, collapsedRows: 2 } })
    expect(wrapper.text()).toContain('展开（2）')
    // 省略 defaultCollapsed 时按 false 处理
    await wrapper.setProps({ searchConfig: { collapsedRows: 2 } })
    expect(wrapper.text()).toContain('收起')
  })

  it('折叠前填写的低频字段：提交时仍带上其值', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request,
      searchSchema: schema,
      searchConfig: { collapsedRows: 2 },
      immediate: false,
    })
    const inputs = wrapper.findAllComponents(Input)
    expect(inputs).toHaveLength(4)
    await inputs[2]!.vm.$emit('update:modelValue', '研发部')
    await Promise.resolve()
    await findButton(wrapper, '收起')!.trigger('click')
    await Promise.resolve()
    await findButton(wrapper, '查询')!.trigger('click')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(wrapper.emitted('search')?.[0]?.[0]).toMatchObject({ dept: '研发部' })
  })
})

describe('ProTable 布局 - 选择提示条', () => {
  it('selectable 时显示已选数量，清空按钮可清空选中', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      selectable: true,
      immediate: false,
    })
    expect(wrapper.text()).toContain('已选择 0 项')
    wrapper.findComponent(Table).vm.$emit('on-selection-change', ROWS)
    await Promise.resolve()
    expect(wrapper.text()).toContain('已选择 2 项')
    await findButton(wrapper, '清空')!.trigger('click')
    expect(wrapper.text()).toContain('已选择 0 项')
  })

  it('showSelectionAlert=false：不渲染提示条', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      selectable: true,
      showSelectionAlert: false,
      immediate: false,
    })
    expect(wrapper.text()).not.toContain('已选择')
    expect(findButton(wrapper, '清空')).toBeUndefined()
  })

  it('selection-alert-actions 插槽：渲染自定义批量操作', async () => {
    const batchAction = defineComponent({
      setup: () => () => h('button', '批量删除'),
    })
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request: makeRequest(), selectable: true, immediate: false },
      { 'selection-alert-actions': batchAction },
    )
    expect(wrapper.text()).toContain('批量删除')
  })
})

describe('ProTable 布局 - 列边界', () => {
  it('headerSlot 显式指定的表头插槽生效', async () => {
    const customHeader = defineComponent({
      setup: () => () => h('span', '自定义表头'),
    })
    const { wrapper } = await mountTable(
      {
        columns: [{ key: 'name', title: '名称', headerSlot: 'customHeader' }],
        request: makeRequest(),
        immediate: false,
      },
      { customHeader },
    )
    expect(wrapper.text()).toContain('自定义表头')
  })

  it('只有 title、没有 key 的列仍可进入列设置', async () => {
    const { wrapper } = await mountTable({
      columns: [{ title: '仅标题列' }],
      request: makeRequest(),
      immediate: false,
    })
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      title?: string
    }>
    expect(tableColumns[0]).toMatchObject({ title: '仅标题列' })
  })
})

describe('ProTable 布局 - 工具项开关', () => {
  it('默认渲染刷新/密度/列设置/全屏四个工具项', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      immediate: false,
    })
    expect(wrapper.findAllComponents(Tooltip).length).toBeGreaterThan(0)
    expect(wrapper.findComponent(Poptip).exists()).toBe(true)
    expect(wrapper.findComponent(Dropdown).exists()).toBe(true)
    // 工具按钮与业务按钮同尺寸：不再使用 small
    const iconButtons = wrapper.findAllComponents(Button).filter(button => button.props('icon'))
    expect(iconButtons).toHaveLength(4)
    expect(
      iconButtons.every(button => {
        const size = button.props('size')
        return !size || size === 'default'
      }),
    ).toBe(true)
  })

  it('toolbarOptions 全部关闭：四个工具项均不渲染', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      immediate: false,
      toolbarOptions: { reload: false, density: false, setting: false, fullscreen: false },
    })
    expect(wrapper.findAllComponents(Tooltip)).toHaveLength(0)
    expect(wrapper.findComponent(Poptip).exists()).toBe(false)
    expect(wrapper.findComponent(Dropdown).exists()).toBe(false)
    // 分页与表格不受影响
    expect(wrapper.findComponent(Table).exists()).toBe(true)
    expect(wrapper.findComponent(Page).exists()).toBe(true)
  })
})
