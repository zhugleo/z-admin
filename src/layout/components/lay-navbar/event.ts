/** 系统设置抽屉的开关事件（轻量模块级共享状态，避免引入事件总线依赖） */
import { ref } from 'vue'

const settingOpen = ref(false)

export function useSettingEvent() {
  return {
    settingOpen,
    openSetting: () => (settingOpen.value = true),
    closeSetting: () => (settingOpen.value = false),
    toggleSetting: () => (settingOpen.value = !settingOpen.value),
  }
}
