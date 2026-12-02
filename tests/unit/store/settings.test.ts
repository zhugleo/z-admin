import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useSettingsStore } from '@/store/modules/settings'

describe('settings store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('初始设置项符合默认值', () => {
    const store = useSettingsStore()
    expect(store.title).toBe('z-admin')
    expect(store.fixedHeader).toBe(true)
    expect(store.hideTabs).toBe(false)
    expect(store.showLogo).toBe(true)
    expect(store.keepAlive).toBe(true)
    expect(store.collapseShowText).toBe(false)
    expect(store.fontSizeScale).toBe(1)
  })

  it('changeSetting 按 key 更新布尔项', () => {
    const store = useSettingsStore()
    store.changeSetting('fixedHeader', false)
    store.changeSetting('hideTabs', true)
    store.changeSetting('collapseShowText', true)
    expect(store.fixedHeader).toBe(false)
    expect(store.hideTabs).toBe(true)
    expect(store.collapseShowText).toBe(true)
  })

  it('changeSetting 可更新标题字符串', () => {
    const store = useSettingsStore()
    store.changeSetting('title', '后台管理')
    expect(store.title).toBe('后台管理')
  })

  it('changeSetting 可更新字号比例', () => {
    const store = useSettingsStore()
    store.changeSetting('fontSizeScale', 1.15)
    expect(store.fontSizeScale).toBe(1.15)
  })
})
