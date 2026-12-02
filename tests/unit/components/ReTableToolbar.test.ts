/**
 * ReTableToolbar 组件测试：工具栏渲染与 showToolbar / 刷新事件 / 密度切换 /
 * 列显隐（单项与全选）/ 列拖拽排序 / 重置（expose）/ localStorage 持久化
 * （保存快照与挂载回放）/ hideDisabled 列锁定。
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { Checkbox, Dropdown } from 'view-ui-plus'
import ReTableToolbar from '@/components/ReTableToolbar'
import type { TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** 普通列 + 多选列组合：selection 列不参与列设置 */
const COLUMNS: TableColumn[] = [
  { type: 'selection', width: 60 },
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' },
  { key: 'remark', title: '备注' },
]

function toolbarColumns(emitted: unknown[][] | undefined): TableColumn[] | undefined {
  const last = emitted?.at(-1)
  return last?.[0] as TableColumn[] | undefined
}

async function mountToolbar(props: Record<string, unknown> = {}, slots?: Record<string, unknown>) {
  return mountWithPlugins(ReTableToolbar, {
    props: { columns: COLUMNS, ...props },
    slots: slots as never,
  })
}

beforeEach(() => {
  localStorage.clear()
})

describe('ReTableToolbar 组件', () => {
  it('渲染工具栏：title 与默认操作按钮；内容插槽渲染', async () => {
    const { wrapper } = await mountToolbar({ title: '用户列表' })
    expect(wrapper.find('.re-table-toolbar__title').text()).toBe('用户列表')
    expect(wrapper.findAll('.re-table-toolbar__toolbar button').length).toBe(4)
    expect(wrapper.find('.re-table-toolbar__content').exists()).toBe(true)
  })

  it('showToolbar=false：隐藏工具栏但保留内容容器与插槽', async () => {
    const { wrapper } = await mountToolbar(
      { showToolbar: false },
      { default: { template: '<p data-testid="table-area">表格区域</p>' } },
    )
    expect(wrapper.find('.re-table-toolbar__toolbar').exists()).toBe(false)
    expect(wrapper.find('[data-testid="table-area"]').text()).toBe('表格区域')
  })

  it('点击刷新按钮 → emit refresh', async () => {
    const { wrapper } = await mountToolbar()
    const refreshBtn = wrapper.findAll('button').find(b => b.find('.ivu-icon-ios-refresh').exists())
    expect(refreshBtn).toBeTruthy()
    await refreshBtn!.trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('密度切换：Dropdown on-click → update:size', async () => {
    const { wrapper } = await mountToolbar()
    wrapper.findComponent(Dropdown).vm.$emit('on-click', 'small')
    expect(wrapper.emitted('update:size')?.[0]).toEqual(['small'])
  })

  it('列显隐：单项 Checkbox 关闭 → update:columns 对应列 show=false，selection 列不动', async () => {
    const { wrapper } = await mountToolbar()
    // 第一个 Checkbox 是"列显示"全选，其后为各普通列
    const checkboxes = wrapper.findAllComponents(Checkbox)
    expect(checkboxes).toHaveLength(4)
    checkboxes[1].vm.$emit('on-change', false)
    const next = toolbarColumns(wrapper.emitted('update:columns'))
    expect(next?.[1]).toMatchObject({ key: 'name', show: false })
    expect(next?.[0]).toEqual(COLUMNS[0])
    // 其余普通列不受影响
    expect(next?.[2]).toMatchObject({ key: 'amount' })
  })

  it('列全选开关：关闭 → 所有普通列 show=false（selection 列保持原位）', async () => {
    const { wrapper } = await mountToolbar()
    wrapper.findAllComponents(Checkbox)[0].vm.$emit('on-change', false)
    const next = toolbarColumns(wrapper.emitted('update:columns'))
    expect(next).toHaveLength(4)
    expect(next?.[0]).toEqual(COLUMNS[0])
    expect(next?.slice(1).every(c => c.show === false)).toBe(true)
  })

  it('列拖拽排序：dragstart + drop → 普通列按新顺序重排，selection 列保持原位', async () => {
    const { wrapper } = await mountToolbar()
    // 列设置面板经 Poptip transfer 渲染在 body
    const items = document.body.querySelectorAll('.re-table-toolbar__settings-item')
    expect(items).toHaveLength(3)
    const nameItem = items[0]
    const remarkItem = items[2]
    nameItem.dispatchEvent(new Event('dragstart'))
    remarkItem.dispatchEvent(new Event('drop'))
    await Promise.resolve()
    const next = toolbarColumns(wrapper.emitted('update:columns'))
    expect(next?.[0]).toEqual(COLUMNS[0])
    expect(next?.map(c => c.key ?? c.type)).toEqual(['selection', 'amount', 'remark', 'name'])
  })

  it('drop 缺少 dragstart：不触发排序', async () => {
    const { wrapper } = await mountToolbar()
    const items = document.body.querySelectorAll('.re-table-toolbar__settings-item')
    items[0].dispatchEvent(new Event('drop'))
    await Promise.resolve()
    expect(wrapper.emitted('update:columns')).toBeUndefined()
  })

  it('resetColumns（expose）：emit update:columns 恢复原列定义并清空持久化', async () => {
    localStorage.setItem(
      're-table-bar:users',
      JSON.stringify({ order: ['name'], hidden: ['amount'], size: 'small' }),
    )
    const { wrapper } = await mountToolbar({ storageKey: 'users' })
    const vm = wrapper.vm as unknown as { resetColumns: () => void }
    vm.resetColumns()
    expect(localStorage.getItem('re-table-bar:users')).toBeNull()
    expect(toolbarColumns(wrapper.emitted('update:columns'))).toEqual(COLUMNS)
  })

  it('hideDisabled 列：对应 Checkbox 禁用，不可切换显隐', async () => {
    const columns: TableColumn[] = [
      { key: 'id', title: 'ID' },
      { key: 'name', title: '名称', hideDisabled: true },
    ]
    const { wrapper } = await mountToolbar({ columns })
    const checkboxes = wrapper.findAllComponents(Checkbox)
    expect(checkboxes[2].props('disabled')).toBe(true)
  })

  it('无 storageKey：不读写持久化', async () => {
    const { wrapper } = await mountToolbar()
    wrapper.findComponent(Dropdown).vm.$emit('on-click', 'large')
    await Promise.resolve()
    expect(wrapper.emitted('update:size')).toHaveLength(1)
    expect(localStorage.length).toBe(0)
  })

  it('持久化-保存：列显隐变化后写入快照（order/hidden/size）', async () => {
    const { wrapper } = await mountToolbar({ storageKey: 'orders' })
    wrapper.findAllComponents(Checkbox)[1].vm.$emit('on-change', false)
    // 模拟父组件 v-model 回写（快照保存依赖 props.columns/density 变化）
    await wrapper.setProps({
      columns: toolbarColumns(wrapper.emitted('update:columns')),
    })
    const raw = localStorage.getItem('re-table-bar:orders')
    expect(raw).toBeTruthy()
    const snapshot = JSON.parse(raw!) as { order: string[]; hidden: string[]; size: string }
    expect(snapshot.order).toEqual(['amount', 'remark'])
    expect(snapshot.hidden).toEqual(['name'])
    expect(snapshot.size).toBe('default')
  })

  it('持久化-保存：密度变化也写入快照', async () => {
    const { wrapper } = await mountToolbar({ storageKey: 'orders' })
    wrapper.findComponent(Dropdown).vm.$emit('on-click', 'small')
    await Promise.resolve()
    const snapshot = JSON.parse(localStorage.getItem('re-table-bar:orders')!) as {
      size: string
    }
    expect(snapshot.size).toBe('small')
  })

  it('持久化-回放：挂载时按快照恢复隐藏列、列顺序与密度', async () => {
    localStorage.setItem(
      're-table-bar:replay',
      JSON.stringify({ order: ['remark', 'amount'], hidden: ['name'], size: 'large' }),
    )
    const { wrapper } = await mountToolbar({ storageKey: 'replay' })
    const events = wrapper.emitted('update:columns')
    expect(events).toHaveLength(1)
    const next = toolbarColumns(events)
    // 隐藏列恢复 + 顺序按快照重排，selection 列保持原位
    expect(next?.[0]).toEqual(COLUMNS[0])
    expect(next?.map(c => c.key)).toEqual([undefined, 'remark', 'amount', 'name'])
    expect(next?.find(c => c.key === 'name')?.show).toBe(false)
    expect(wrapper.emitted('update:size')?.[0]).toEqual(['large'])
  })

  it('持久化-回放：快照 JSON 损坏时静默跳过', async () => {
    localStorage.setItem('re-table-bar:broken', 'not-json{')
    const { wrapper } = await mountToolbar({ storageKey: 'broken' })
    expect(wrapper.emitted('update:columns')).toBeUndefined()
    expect(wrapper.emitted('update:size')).toBeUndefined()
  })

  it('持久化-回放：无快照时不发出任何事件', async () => {
    const { wrapper } = await mountToolbar({ storageKey: 'empty' })
    expect(wrapper.emitted('update:columns')).toBeUndefined()
    expect(wrapper.emitted('update:size')).toBeUndefined()
  })
})
