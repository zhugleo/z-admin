/**
 * 主题钩子：写入 <html> 的语义变量、亮暗切换、持久化恢复。
 * 侧栏令牌是行内样式，优先级高于一切 CSS 规则，写错只能靠这类测试兜住。
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDataThemeChange } from '@/layout/hooks/useDataThemeChange'
import { LAYOUT_STORAGE_KEY } from '@/layout/hooks/theme'
import { useThemeStore } from '@/store/modules/theme'
import { storageLocal } from '@/utils/storage'

const root = document.documentElement
const cssVar = (name: string): string => root.style.getPropertyValue(name)

beforeAll(() => {
  setActivePinia(createPinia())
})

beforeEach(() => {
  storageLocal.removeItem(LAYOUT_STORAGE_KEY)
  root.removeAttribute('data-theme')
  root.classList.remove('dark')
  root.removeAttribute('style')
  document.body.removeAttribute('layout')
})

describe('layout / 主题切换', () => {
  it('initTheme 无持久化数据时应用默认主题并写入语义变量', () => {
    const { initTheme } = useDataThemeChange()
    initTheme()

    expect(root.getAttribute('data-theme')).toBe('default')
    expect(cssVar('--admin-bg-sidebar')).toBe('#001428')
    expect(cssVar('--admin-primary-light-1')).toBeTruthy()
    expect(cssVar('--admin-primary-dark-2')).toBeTruthy()
    expect(document.body.getAttribute('layout')).toBe('vertical')
  })

  it('initTheme 按持久化配置恢复主题、亮暗与布局', () => {
    storageLocal.setItem(LAYOUT_STORAGE_KEY, {
      theme: 'light',
      darkMode: true,
      layout: 'horizontal',
      themeColor: '#ff6600',
    })
    const { initTheme, currentTheme, dataTheme } = useDataThemeChange()
    initTheme()

    expect(currentTheme.value).toBe('light')
    expect(dataTheme.value).toBe(true)
    expect(root.classList.contains('dark')).toBe(true)
    expect(root.getAttribute('data-theme')).toBe('light')
    // 白底主题在暗色下走 darkSidebar 变体
    expect(cssVar('--admin-bg-sidebar')).toBe('#1c1c1c')
    expect(cssVar('--admin-color-primary')).toBe('#ff6600')
    expect(document.body.getAttribute('layout')).toBe('horizontal')
  })

  it('dataThemeChange 切换亮暗时重写侧栏令牌', () => {
    const { applyTheme, dataThemeChange } = useDataThemeChange()
    applyTheme('default')
    dataThemeChange(true)

    expect(root.classList.contains('dark')).toBe(true)
    // 「道奇蓝」本身是深色侧栏，没有 darkSidebar 变体，暗色下沿用同一底色
    expect(cssVar('--admin-bg-sidebar')).toBe('#001428')

    dataThemeChange(false)
    expect(root.classList.contains('dark')).toBe(false)
    expect(cssVar('--admin-bg-sidebar')).toBe('#001428')
  })

  it('applyTheme 切换主题色板（侧栏底色与 Logo 配色跟随主题）', () => {
    const { applyTheme } = useDataThemeChange()
    applyTheme('default')
    expect(cssVar('--admin-bg-sidebar')).toBe('#001428')
    expect(cssVar('--admin-sidebar-logo-bg')).toBe('#002040')
    expect(cssVar('--admin-sidebar-logo-text')).toBe('#ffffff')

    applyTheme('light')
    expect(root.getAttribute('data-theme')).toBe('light')
    expect(cssVar('--admin-bg-sidebar')).toBe('#ffffff')
    // SystemLogo 的内联 SVG 直接消费这两个变量，切主题即换 Logo 配色
    expect(cssVar('--admin-sidebar-logo-bg')).toBe('#ffffff')
    expect(cssVar('--admin-sidebar-logo-text')).toBe('rgba(0,0,0,0.85)')
  })

  it('setThemeColor 覆盖主色并重算梯度', () => {
    const { setThemeColor } = useDataThemeChange()
    setThemeColor('#123456')
    expect(cssVar('--admin-color-primary')).toBe('#123456')
    expect(cssVar('--admin-primary-light-1')).not.toBe('')
  })

  it('每次变更都会持久化到 layout 存储', () => {
    const { applyTheme, setLayout } = useDataThemeChange()
    applyTheme('default')
    setLayout('mix')

    const saved = storageLocal.getItem<{ theme: string; layout: string }>(LAYOUT_STORAGE_KEY)
    expect(saved?.theme).toBe('default')
    expect(saved?.layout).toBe('mix')
    expect(useThemeStore().layout).toBe('mix')
  })
})
