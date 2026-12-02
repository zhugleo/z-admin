import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useThemeStore } from '@/store/modules/theme'

describe('theme store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('初始为浅色纵向布局', () => {
    const store = useThemeStore()
    expect(store.mode).toBe('light')
    expect(store.darkMode).toBe(false)
    expect(store.layout).toBe('vertical')
  })

  it('setMode 同步 darkMode', () => {
    const store = useThemeStore()
    store.setMode('dark')
    expect(store.mode).toBe('dark')
    expect(store.darkMode).toBe(true)
    store.setMode('light')
    expect(store.darkMode).toBe(false)
  })

  it('setDarkMode 反向同步 mode', () => {
    const store = useThemeStore()
    store.setDarkMode(true)
    expect(store.mode).toBe('dark')
    store.setDarkMode(false)
    expect(store.mode).toBe('light')
  })

  it('toggleMode 在明暗间切换', () => {
    const store = useThemeStore()
    store.toggleMode()
    expect(store.mode).toBe('dark')
    store.toggleMode()
    expect(store.mode).toBe('light')
  })

  it('setLayout 与 setThemeColor 更新', () => {
    const store = useThemeStore()
    store.setLayout('mix')
    store.setThemeColor('#1677ff')
    expect(store.layout).toBe('mix')
    expect(store.themeColor).toBe('#1677ff')
  })
})
