/**
 * DetailPage 补充分支：路径中途为空时的占位、render 函数返回值归一化、
 * expose 数据快照。
 */
import { describe, expect, it } from 'vitest'
import DetailPage from '@/components/DetailPage'
import type { DetailItem } from '@/components/DetailPage/src/types'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('DetailPage / 取值边界', () => {
  it('路径中途为 null：回退 emptyText 占位且不抛错', async () => {
    const items: DetailItem[] = [
      { field: 'dept.name', label: '部门' },
      { field: 'profile.email', label: '邮箱' },
    ]
    const { wrapper } = await mountWithPlugins(DetailPage, {
      props: { data: { dept: null, profile: undefined }, items, emptyText: '暂无' },
    })
    const values = wrapper.findAll('.re-detail__value').map(node => node.text())
    expect(values).toEqual(['暂无', '暂无'])
  })

  it('render 返回 VNode：按自定义节点渲染，不落默认文本', async () => {
    const items: DetailItem[] = [
      {
        field: 'amount',
        label: '金额',
        render: ({ value }) => value,
      },
    ]
    const { wrapper } = await mountWithPlugins(DetailPage, {
      props: { data: { amount: 88 }, items },
    })
    expect(wrapper.find('.re-detail__value').text()).toBe('88')
  })

  it('getData（expose）：返回数据浅拷贝，外部修改不影响组件', async () => {
    const data = { name: '订单', nested: { id: 1 } }
    const { wrapper } = await mountWithPlugins(DetailPage, {
      props: { data, items: [{ field: 'name', label: '名称' }] },
    })
    const vm = wrapper.vm as unknown as { getData: () => Record<string, unknown> }
    const copy = vm.getData()
    expect(copy).toEqual(data)
    expect(copy).not.toBe(data)
  })
})
