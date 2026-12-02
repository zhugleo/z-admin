/**
 * 菜单图标渲染：来源协议（ivu/ 字体图标、local/ 内置 SVG）、组件直传、缺省首字占位。
 * 图标名写错时会静默退化成文字，菜单看起来"缺图标"，用测试锁住映射规则。
 */
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import MenuIcon from '@/layout/components/lay-sidebar/components/MenuIcon.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('layout / 菜单图标', () => {
  it('ivu/ 前缀渲染 view-ui-plus 字体图标', async () => {
    const { wrapper } = await mountWithPlugins(MenuIcon, {
      props: { icon: 'ivu/ios-home', title: '首页' },
    })
    expect(wrapper.find('.ivu-icon').exists()).toBe(true)
    expect(wrapper.find('.menu-icon--fallback').exists()).toBe(false)
  })

  it('local/ 前缀渲染内置 SVG', async () => {
    const { wrapper } = await mountWithPlugins(MenuIcon, {
      props: { icon: 'local/setting', title: '系统' },
    })
    expect(wrapper.find('svg').exists()).toBe(true)
    expect(wrapper.find('.menu-icon--fallback').exists()).toBe(false)
  })

  it('图标名写错时回退首字占位并告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = await mountWithPlugins(MenuIcon, {
      props: { icon: 'ep/not-exists', title: '系统' },
    })
    expect(wrapper.find('.menu-icon--fallback').text()).toBe('系')
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('直接传组件时渲染该组件', async () => {
    const Custom = () => h('i', { class: 'custom-icon' })
    const { wrapper } = await mountWithPlugins(MenuIcon, { props: { icon: Custom } })
    expect(wrapper.find('.custom-icon').exists()).toBe(true)
  })

  it('没有图标时用标题首字占位', async () => {
    const { wrapper } = await mountWithPlugins(MenuIcon, { props: { title: 'role' } })
    expect(wrapper.find('.menu-icon--fallback').text()).toBe('R')
  })

  it('没有标题时占位符为点号', async () => {
    const { wrapper } = await mountWithPlugins(MenuIcon, {})
    expect(wrapper.find('.menu-icon--fallback').text()).toBe('·')
  })
})
