/**
 * 基础展示组件 axe 可访问性扫描：ReCol / ReSegmented / DetailPage。
 * ReText 已在 smoke.test.ts 覆盖，此处不重复。
 */
import { describe, expect, it } from 'vitest'
import { Row } from 'view-ui-plus'
import { defineComponent, h } from 'vue'
import DetailPage from '@/components/DetailPage'
import ReCol from '@/components/ReCol'
import ReSegmented from '@/components/ReSegmented'
import { axeComponent } from '../../utils/axe'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('axe 组件扫描（基础层）', () => {
  it('ReCol 无可访问性违规', async () => {
    const RowWrapped = defineComponent({
      name: 'RowWrapped',
      setup(_, { slots }) {
        return () => h(Row, null, { default: () => slots.default?.() })
      },
    })
    const { wrapper } = await mountWithPlugins(RowWrapped, {
      slots: { default: () => h(ReCol, { span: 12 }, { default: () => h('span', '栅格内容') }) },
    })
    const results = await axeComponent(wrapper.element as HTMLElement)
    expect(results).toHaveNoViolations()
  })

  it('ReSegmented 无可访问性违规', async () => {
    const { wrapper } = await mountWithPlugins(ReSegmented, {
      props: { modelValue: 'day', options: ['日', '周', '月'] },
    })
    const results = await axeComponent(wrapper.element as HTMLElement)
    expect(results).toHaveNoViolations()
  })

  it('DetailPage 无可访问性违规', async () => {
    const { wrapper } = await mountWithPlugins(DetailPage, {
      props: {
        title: '订单详情',
        // Spin show=false 时不渲染内容（DetailPage 已知缺陷），传 loading 保证有可扫描内容
        loading: true,
        data: { name: 'A001', amount: 10 },
        items: [
          { field: 'name', label: '订单号' },
          { field: 'amount', label: '金额' },
        ],
      },
    })
    const results = await axeComponent(wrapper.element as HTMLElement)
    expect(results).toHaveNoViolations()
  })
})
