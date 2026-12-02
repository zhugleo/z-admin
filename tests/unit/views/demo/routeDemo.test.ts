/**
 * 多级路由演示页测试：分别用带 name/meta.title 与缺失两者的路由挂载，
 * 校验页面展示的 path / name / meta.title 来自当前路由。
 */
import { defineComponent } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import { describe, expect, it } from 'vitest'
import RouteDemo from '@/views/demo/route-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

const placeholder = defineComponent({ render: () => null })

const routes: RouteRecordRaw[] = [
  { path: '/', component: placeholder },
  {
    path: '/demo/nested/second/third',
    name: 'DemoThirdLevel',
    component: RouteDemo,
    meta: { title: '三级页面' },
  },
  { path: '/demo/plain', component: RouteDemo },
]

describe('demo · 多级路由示例页', () => {
  it('展示当前命中的 path / name / meta.title', async () => {
    const { wrapper, router } = await mountWithPlugins(RouteDemo, { routes })
    await router.push('/demo/nested/second/third')
    await router.isReady()

    expect(wrapper.text()).toContain('/demo/nested/second/third')
    expect(wrapper.text()).toContain('DemoThirdLevel')
    expect(wrapper.text()).toContain('三级页面')
    expect(wrapper.find('.route-demo').exists()).toBe(true)
  })

  it('路由未定义 name 与 meta.title 时展示占位符 -', async () => {
    const { wrapper, router } = await mountWithPlugins(RouteDemo, { routes })
    await router.push('/demo/plain')
    await router.isReady()

    const values = wrapper.findAll('dd').map(node => node.text())
    expect(values).toEqual(['/demo/plain', '-', '-'])
  })
})
