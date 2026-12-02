/**
 * ReTableToolbar 补充分支：外部 size 变更同步密度、拖拽源列已被移出时忽略排序、
 * 快照为 JSON null 时跳过回放、全屏按钮点击。
 */
import { beforeEach, describe, expect, it } from 'vitest'
import ReTableToolbar from '@/components/ReTableToolbar'
import type { TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const COLUMNS: TableColumn[] = [
  { type: 'selection', width: 60 },
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' },
  { key: 'remark', title: '备注' },
]

beforeEach(() => {
  localStorage.clear()
})

describe('ReTableToolbar / 补充分支', () => {
  it('props.size 变化后同步密度并写入快照', async () => {
    const { wrapper } = await mountWithPlugins(ReTableToolbar, {
      props: { columns: COLUMNS, storageKey: 'size-sync' },
    })

    await wrapper.setProps({ size: 'large' })
    await Promise.resolve()

    const snapshot = JSON.parse(localStorage.getItem('re-table-bar:size-sync')!) as {
      size: string
    }
    expect(snapshot.size).toBe('large')
  })

  it('拖拽源列已从列配置中移除时忽略排序', async () => {
    const { wrapper } = await mountWithPlugins(ReTableToolbar, {
      props: { columns: COLUMNS },
    })

    const items = document.body.querySelectorAll('.re-table-toolbar__settings-item')
    items[0].dispatchEvent(new Event('dragstart'))

    // 拖拽进行中把该列从 props 里移除，drop 时索引已查不到
    await wrapper.setProps({ columns: COLUMNS.filter(column => column.key !== 'name') })
    items[2].dispatchEvent(new Event('drop'))
    await Promise.resolve()

    expect(wrapper.emitted('update:columns')).toBeUndefined()
  })

  it('快照内容为 JSON null 时不回放', async () => {
    localStorage.setItem('re-table-bar:null-snapshot', 'null')

    const { wrapper } = await mountWithPlugins(ReTableToolbar, {
      props: { columns: COLUMNS, storageKey: 'null-snapshot' },
    })

    expect(wrapper.emitted('update:columns')).toBeUndefined()
    expect(wrapper.emitted('update:size')).toBeUndefined()
  })

  it('列缺 title 时列设置里用 key 兜底显示', async () => {
    const { wrapper } = await mountWithPlugins(ReTableToolbar, {
      props: { columns: [{ key: 'amount' }, { type: 'selection' }] },
    })

    const items = Array.from(document.body.querySelectorAll('.re-table-toolbar__settings-item'))
    expect(items.some(item => item.textContent?.includes('amount'))).toBe(true)
    expect(wrapper.find('.re-table-toolbar__toolbar').exists()).toBe(true)
  })

  it('点击全屏按钮走 toggle 入口，jsdom 无 Fullscreen API 时安全降级', async () => {
    const { wrapper } = await mountWithPlugins(ReTableToolbar, { props: { columns: COLUMNS } })
    const fullscreenBtn = wrapper
      .findAll('button')
      .find(button => button.find('.ivu-icon-ios-expand').exists())

    expect(fullscreenBtn).toBeTruthy()
    await fullscreenBtn!.trigger('click')

    // jsdom 无法真正进入全屏：不抛出、图标维持展开态即为降级正确
    expect(document.fullscreenElement).toBeFalsy()
    expect(wrapper.find('.ivu-icon-ios-expand').exists()).toBe(true)
  })
})
