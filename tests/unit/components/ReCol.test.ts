/**
 * ReCol 组件测试：栅格属性透传 / 响应式断点透传 / 默认插槽渲染。
 */
import { describe, expect, it } from 'vitest'
import { Col } from 'view-ui-plus'
import { Row } from 'view-ui-plus'
import { defineComponent, h } from 'vue'
import ReCol from '@/components/ReCol'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** ReCol 必须置于 Row 内使用（iView 约定），统一经此包装挂载 */
const RowWrapped = defineComponent({
  name: 'RowWrapped',
  setup(_, { slots }) {
    return () => h(Row, null, { default: () => slots.default?.() })
  },
})

async function mountReCol(props: Record<string, unknown> = {}) {
  return mountWithPlugins(RowWrapped, {
    slots: { default: () => h(ReCol, props, { default: () => h('span', '列内容') }) },
  })
}

describe('ReCol 组件', () => {
  it('span/order/offset/push/pull 透传给 view-ui-plus Col', async () => {
    const { wrapper } = await mountReCol({ span: 8, order: 2, offset: 1, push: 1, pull: 1 })
    const col = wrapper.findComponent(ReCol).findComponent(Col)
    expect(col.props('span')).toBe(8)
    expect(col.props('order')).toBe(2)
    expect(col.props('offset')).toBe(1)
    expect(col.props('push')).toBe(1)
    expect(col.props('pull')).toBe(1)
  })

  it('响应式断点（对象与数字）透传', async () => {
    const { wrapper } = await mountReCol({ xs: 24, sm: 12, md: { span: 8, offset: 2 } })
    const col = wrapper.findComponent(ReCol).findComponent(Col)
    expect(col.props('xs')).toBe(24)
    expect(col.props('sm')).toBe(12)
    expect(col.props('md')).toEqual({ span: 8, offset: 2 })
  })

  it('未设置的属性不产生覆盖（保持 undefined，由 Col 使用内部默认值）', async () => {
    const { wrapper } = await mountReCol({ span: 12 })
    const col = wrapper.findComponent(ReCol).findComponent(Col)
    expect(col.props('span')).toBe(12)
    expect(col.props('offset')).toBeUndefined()
    expect(col.props('lg')).toBeUndefined()
  })

  it('默认插槽内容渲染', async () => {
    const { wrapper } = await mountReCol({ span: 24 })
    expect(wrapper.text()).toContain('列内容')
  })
})
