/** 头部设置入口：图标按钮点击后打开同一个设置抽屉状态。 */
import { describe, expect, it } from 'vitest'
import SettingButton from '@/layout/components/lay-navbar/SettingButton.vue'
import { useSettingEvent } from '@/layout/components/lay-navbar/event'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('layout / 设置入口', () => {
  it('点击图标按钮打开设置抽屉', async () => {
    const { settingOpen, closeSetting } = useSettingEvent()
    closeSetting()
    const { wrapper } = await mountWithPlugins(SettingButton)
    const button = wrapper.find('button')
    expect(button.attributes('aria-label')).toBe('系统设置')
    expect(button.text()).toBe('')
    // 与搜索/通知/全屏的 SVG 保持同一尺寸体系：18×18 / 24 视口
    const icon = button.find('svg')
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('width')).toBe('18')
    expect(icon.attributes('height')).toBe('18')
    expect(icon.attributes('viewBox')).toBe('0 0 24 24')

    await button.trigger('click')
    expect(settingOpen.value).toBe(true)
    closeSetting()
  })
})
