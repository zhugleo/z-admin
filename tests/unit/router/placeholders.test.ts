/**
 * 路由占位组件：真实页面落地前保证菜单可跳转不白屏。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { LayoutPlaceholder, Placeholder } from '@/router/modules/placeholders'

describe('router / 占位组件', () => {
  it('Placeholder 按标题渲染占位文案', () => {
    const wrapper = mount(Placeholder('演示页'))
    expect(wrapper.text()).toContain('演示页')
  })

  it('LayoutPlaceholder 透传默认插槽', () => {
    const wrapper = mount(LayoutPlaceholder, { slots: { default: '<p class="inner">内容</p>' } })
    expect(wrapper.find('.inner').text()).toBe('内容')
  })
})
