/**
 * 设置抽屉开关事件：模块级共享状态，三个操作都必须能改到同一个 ref。
 */
import { describe, expect, it } from 'vitest'
import { useSettingEvent } from '@/layout/components/lay-navbar/event'

describe('layout / 设置抽屉开关', () => {
  it('open / close / toggle 作用于同一份状态', () => {
    const a = useSettingEvent()
    const b = useSettingEvent()

    a.closeSetting()
    expect(b.settingOpen.value).toBe(false)

    a.openSetting()
    expect(b.settingOpen.value).toBe(true)

    b.toggleSetting()
    expect(a.settingOpen.value).toBe(false)

    b.toggleSetting()
    expect(a.settingOpen.value).toBe(true)
    a.closeSetting()
  })
})
