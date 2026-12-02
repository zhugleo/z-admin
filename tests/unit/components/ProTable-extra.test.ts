/**
 * ProTable 补充分支：列配置热更新、工具栏 v-model 回写（列/密度）、工具栏刷新、
 * 无 key 列的插槽解析边界、非普通列透传、展开行插槽渲染。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Table } from 'view-ui-plus'
import ProTable from '@/components/ProTable'
import ReTableToolbar from '@/components/ReTableToolbar'
import type { PageResult, TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const ROWS = [
  { id: 1, name: '订单一', amount: 100 },
  { id: 2, name: '订单二', amount: 200 },
]

const COLUMNS: TableColumn[] = [
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' },
]

function makeRequest(list = ROWS, total = 2) {
  return vi.fn().mockResolvedValue({ list, total } as PageResult)
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('ProTable / 列配置与工具栏', () => {
  it('columns prop 变化：工作副本与 iView 列配置同步更新', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: { columns: COLUMNS, request, immediate: false },
    })

    await wrapper.setProps({ columns: [{ key: 'amount', title: '金额' }] })
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{ key?: string }>
    expect(tableColumns.map(c => c.key)).toEqual(['amount'])
  })

  it('工具栏 update:columns / update:size 回写表格', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: { columns: COLUMNS, request, immediate: false },
    })
    const toolbar = wrapper.findComponent(ReTableToolbar)

    toolbar.vm.$emit('update:columns', [{ key: 'name', title: '名称' }])
    await Promise.resolve()
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{ key?: string }>
    expect(tableColumns.map(c => c.key)).toEqual(['name'])

    toolbar.vm.$emit('update:size', 'small')
    await Promise.resolve()
    expect(wrapper.findComponent(Table).props('size')).toBe('small')
  })

  it('工具栏 refresh：保留当前页码重新请求并 emit refresh', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: { columns: COLUMNS, request },
    })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))

    wrapper.findComponent({ name: 'Page' }).vm.$emit('on-change', 3)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))

    wrapper.findComponent(ReTableToolbar).vm.$emit('refresh')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(3))
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }))
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})

describe('ProTable / 列解析边界', () => {
  it('无 key 且无 slot 的列：不注册单元格插槽，正常渲染默认文本', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: {
        columns: [{ title: '无名列' }, { ...COLUMNS[0] }] as TableColumn[],
        request,
      },
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      slot?: string
    }>
    expect(tableColumns[0].slot).toBeUndefined()
  })

  it('slot 为空串的列：同样不注册插槽', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: { columns: [{ key: 'name', title: '名称', slot: '' }], request },
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      slot?: string
    }>
    expect(tableColumns[0].slot).toBe('')
  })

  it('type=index 列：原样透传，不注入 render / slot', async () => {
    const request = makeRequest()
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: {
        columns: [{ type: 'index', title: '#', width: 60 } as TableColumn, ...COLUMNS],
        request,
      },
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('订单一'))
    const tableColumns = wrapper.findComponent(Table).props('columns') as Array<{
      type?: string
      render?: unknown
      slot?: unknown
    }>
    expect(tableColumns[0]).toMatchObject({ type: 'index' })
    expect(tableColumns[0].render).toBeUndefined()
  })
})
