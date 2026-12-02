/**
 * Pinia store 统一出口
 *
 * 业务层统一从 '@/store' 导入 store 实例 / 安装函数与各 store hook。
 */
import { createPinia } from 'pinia'
import type { App } from 'vue'

/** 全局 Pinia 实例（需要显式传实例的 hook 可复用它） */
export const store = createPinia()

/** 在 main.ts 中安装 Pinia */
export function setupStore(app: App): void {
  app.use(store)
}

export { useUserStore, useUserStoreHook } from './modules/user'
export { useAppStore, useAppStoreHook } from './modules/app'
export { useSettingsStore, useSettingsStoreHook } from './modules/settings'
export { useMultiTagsStore, useMultiTagsStoreHook } from './modules/multiTags'
export { usePermissionStore, usePermissionStoreHook } from './modules/permission'
export { useThemeStore, useThemeStoreHook } from './modules/theme'
export type { CacheOperateMode, CacheOperateOptions } from './modules/permission'
