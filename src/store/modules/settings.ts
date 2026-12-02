/**
 * settings store：可由用户调整的系统设置项
 *
 * fixedHeader / hideTabs 归本 store（组件 A 布局消费）。
 */
import { defineStore } from 'pinia'
import { reactive, toRefs } from 'vue'
import type { SettingsState } from '@/types/store'

/** settings store（setup 写法） */
export const useSettingsStore = defineStore('settings', () => {
  const state = reactive<SettingsState>({
    title: 'z-admin',
    fixedHeader: true,
    hiddenSideBar: false,
    hideTabs: false,
    showLogo: true,
    keepAlive: true,
    collapseShowText: false,
    mixSecondaryPinned: true,
    mixSecondaryWidth: 200,
    fontSizeScale: 1,
  })

  /** 按 key 更新单个设置项（类型安全） */
  function changeSetting<K extends keyof SettingsState>(key: K, value: SettingsState[K]): void {
    state[key] = value
  }

  return { ...toRefs(state), changeSetting }
})

/** 兼容旧代码的 hook 入口 */
export function useSettingsStoreHook(): ReturnType<typeof useSettingsStore> {
  return useSettingsStore()
}
