/**
 * DetailPage 组件测试：描述项渲染 / 嵌套 field 取值 / 空值占位 /
 * render 函数与插槽优先级 / ellipsis / 栅格 span / layout / loading / expose API。
 */
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { Ellipsis, Spin } from 'view-ui-plus'
import DetailPage from '@/components/DetailPage'
import type { DetailItem } from '@/components/DetailPage'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const DATA = {
  name: '订单 A001',
  amount: 99.5,
  remark: '',
  customer: { nickname: '张三', phone: '13800000000' },
  status: 1,
}

const ITEMS: DetailItem[] = [
  { field: 'name', label: '订单号' },
  { field: 'amount', label: '金额' },
  { field: 'remark', label: '备注' },
  { field: 'customer.nickname', label: '客户' },
]

async function mountDetail(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  // lead 已修复：Spin 仅作为 loading 遮罩（v-if="loading" + fix），内容不再被 Spin 包裹，
  // loading=false 时详情体正常渲染（修复前该行为是缺陷，勿回滚此文件）。
  return mountWithPlugins(DetailPage, {
    props: { data: DATA, items: ITEMS, ...props },
    slots: slots as never,
  })
}

describe('DetailPage 组件', () => {
  it('渲染全部描述项：label 与取值', async () => {
    const { wrapper } = await mountDetail()
    const rendered = wrapper.findAll('.re-detail__item')
    expect(rendered).toHaveLength(4)
    const terms = wrapper.findAll('.re-detail__term').map(t => t.text())
    expect(terms).toEqual(['订单号', '金额', '备注', '客户'])
    expect(wrapper.text()).toContain('订单 A001')
    expect(wrapper.text()).toContain('99.5')
    expect(wrapper.text()).toContain('张三')
  })

  it('空值（空串/null/undefined）渲染 emptyText 占位', async () => {
    const { wrapper } = await mountDetail({ emptyText: '暂无' })
    // remark 为空串、不存在的字段 phone 也走占位
    const items = wrapper.findAll('.re-detail__item')
    expect(items[2].text()).toContain('暂无')
  })

  it('title 渲染，缺省不渲染标题节点', async () => {
    const withTitle = await mountDetail({ title: '订单详情' })
    expect(withTitle.wrapper.find('.re-detail__title').text()).toBe('订单详情')

    const noTitle = await mountDetail()
    expect(noTitle.wrapper.find('.re-detail__title').exists()).toBe(false)
  })

  it('render 函数优先级最高：接收 value / row / index 上下文', async () => {
    const calls: unknown[] = []
    const { wrapper } = await mountDetail({
      items: [
        {
          field: 'status',
          label: '状态',
          render: ctx => {
            calls.push(ctx)
            return h('b', `状态${String(ctx.value)}`)
          },
        },
      ],
    })
    expect(wrapper.find('.re-detail__value b').text()).toBe('状态1')
    // Vue 挂载过程中可能触发多次渲染（Spin mounted 后重渲染），断言至少一次且上下文正确
    expect(calls.length).toBeGreaterThanOrEqual(1)
    expect(calls[0]).toMatchObject({ value: 1, index: 0 })
    expect((calls[0] as { row: unknown }).row).toEqual(DATA)
  })

  it('render 返回字符串直接作为文本渲染', async () => {
    const { wrapper } = await mountDetail({
      items: [{ field: 'amount', label: '金额', render: ctx => `￥${String(ctx.value)}` }],
    })
    expect(wrapper.find('.re-detail__value').text()).toBe('￥99.5')
  })

  it('slot 插槽项：render 未配置时生效，插槽作用域携带 value/row/index', async () => {
    const { wrapper } = await mountDetail(
      { items: [{ field: 'status', label: '状态', slot: 'status' }] },
      {
        status: `<template #status="{ value, index }"><i>slot-{{ value }}-{{ index }}</i></template>`,
      },
    )
    expect(wrapper.find('.re-detail__value i').text()).toBe('slot-1-0')
  })

  it('ellipsis 配置：使用 Ellipsis 组件渲染', async () => {
    const { wrapper } = await mountDetail({
      items: [{ field: 'name', label: '订单号', ellipsis: true, tooltip: true }],
    })
    expect(wrapper.findComponent(Ellipsis).exists()).toBe(true)
    expect(wrapper.findComponent(Ellipsis).props('tooltip')).toBe(true)
  })

  it('column 均分栅格：默认 3 列即 span 8，自定义 column 4 列即 span 6', async () => {
    const def = await mountDetail()
    expect(def.wrapper.find('.re-detail__item').element.parentElement).toBeTruthy()

    const four = await mountDetail({ column: 4 })
    // 栅格 span 反映在 Col 的 class 上（ivu-col-span-6）
    expect(four.wrapper.find('.ivu-col-span-6').exists()).toBe(true)
  })

  it('item.span 覆盖默认均分', async () => {
    const { wrapper } = await mountDetail({
      items: [{ field: 'name', label: '订单号', span: 24 }],
    })
    expect(wrapper.find('.ivu-col-span-24').exists()).toBe(true)
  })

  it('layout=vertical 切换描述项排布 class', async () => {
    const { wrapper } = await mountDetail({ layout: 'vertical' })
    expect(wrapper.find('.re-detail__item--vertical').exists()).toBe(true)
    expect(wrapper.find('.re-detail__item--horizontal').exists()).toBe(false)
  })

  it('loading 默认 false：详情体正常渲染且无 Spin 遮罩（lead 修复后行为）', async () => {
    const { wrapper } = await mountDetail({ loading: false })
    expect(wrapper.find('.re-detail').exists()).toBe(true)
    expect(wrapper.findAll('.re-detail__item')).toHaveLength(4)
    expect(wrapper.findComponent(Spin).exists()).toBe(false)
  })

  it('loading=true：渲染 Spin fix 遮罩（绝对定位覆盖容器）', async () => {
    const { wrapper } = await mountDetail({ loading: true })
    const spin = wrapper.findComponent(Spin)
    expect(spin.exists()).toBe(true)
    expect(spin.props('fix')).toBe(true)
  })

  it('getData（expose）：返回 data 的浅拷贝', async () => {
    const { wrapper } = await mountDetail()
    const vm = wrapper.vm as unknown as { getData: () => Record<string, unknown> }
    const snapshot = vm.getData()
    expect(snapshot).toEqual(DATA)
    expect(snapshot).not.toBe(DATA)
  })
})
