/**
 * theme store：主题数据态
 *
 * 只保存 mode / darkMode / layout / themeColor 等数据态，
 * 不定义任何色值令牌；CSS 变量与 9 级梯度由组件 A 在 @theme 层实现。
 * layout 的唯一权威来源在本 store（app store 不持有）。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { LayoutMode } from '@/types/store'

/** theme store（setup 写法） */
export const useThemeStore = defineStore('theme', () => {
  const mode = ref<'light' | 'dark'>('light')
  const darkMode = ref(false)
  const layout = ref<LayoutMode>('vertical')
  /** 主题主色数据态；留空表示由组件 A 注入令牌基准色 */
  const themeColor = ref<string>('')

  /** 设置明暗模式（同步 darkMode） */
  function setMode(value: 'light' | 'dark'): void {
    mode.value = value
    darkMode.value = value === 'dark'
  }

  /** 设置暗色标记（同步 mode） */
  function setDarkMode(value: boolean): void {
    darkMode.value = value
    mode.value = value ? 'dark' : 'light'
  }

  /** 切换明暗模式 */
  function toggleMode(): void {
    setMode(mode.value === 'dark' ? 'light' : 'dark')
  }

  /** 设置布局模式 */
  function setLayout(value: LayoutMode): void {
    layout.value = value
  }

  /** 设置主题主色（仅数据，不写 CSS 变量） */
  function setThemeColor(value: string): void {
    themeColor.value = value
  }

  return {
    mode,
    darkMode,
    layout,
    themeColor,
    setMode,
    setDarkMode,
    toggleMode,
    setLayout,
    setThemeColor,
  }
})

/** 兼容旧代码的 hook 入口 */
export function useThemeStoreHook(): ReturnType<typeof useThemeStore> {
  return useThemeStore()
}
