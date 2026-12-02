/**
 * app store：运行时 UI 状态
 *
 * 只持有 sidebar.opened / device / viewportSize；
 * layout / darkMode / themeColor 归 theme store，fixedHeader / hideTabs 归 settings store。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AppState, DeviceType } from '@/types/store'

/** app store（setup 写法） */
export const useAppStore = defineStore('app', () => {
  const sidebar = ref<AppState['sidebar']>({
    opened: true,
    withoutAnimation: false,
    isClickCollapse: false,
  })
  const device = ref<DeviceType>('desktop')
  const viewportSize = ref<AppState['viewportSize']>({ width: 1920, height: 1080 })

  /** 切换侧边栏展开状态 */
  function toggleSidebar(): void {
    sidebar.value.opened = !sidebar.value.opened
  }

  /** 设置侧边栏展开状态 */
  function setSidebarOpened(opened: boolean): void {
    sidebar.value.opened = opened
  }

  /** 标记本次折叠是否为手动点击 */
  function setClickCollapse(isClickCollapse: boolean): void {
    sidebar.value.isClickCollapse = isClickCollapse
  }

  /** 设置设备类型 */
  function setDevice(value: DeviceType): void {
    device.value = value
  }

  /** 更新视口尺寸 */
  function setViewportSize(width: number, height: number): void {
    viewportSize.value = { width, height }
  }

  return {
    sidebar,
    device,
    viewportSize,
    toggleSidebar,
    setSidebarOpened,
    setClickCollapse,
    setDevice,
    setViewportSize,
  }
})

/** 兼容旧代码的 hook 入口 */
export function useAppStoreHook(): ReturnType<typeof useAppStore> {
  return useAppStore()
}
