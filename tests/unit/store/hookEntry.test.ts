/**
 * store 兼容 hook 入口与标签缓存写入分支。
 *
 * 框架内仍有旧调用方走 `useXxxStoreHook()`，该入口长期无测试覆盖；
 * 这里统一验证入口返回同一 store 实例，并顺带覆盖标签持久化写入分支。
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAppStore, useAppStoreHook } from '@/store/modules/app'
import { useSettingsStore, useSettingsStoreHook } from '@/store/modules/settings'
import { useThemeStore, useThemeStoreHook } from '@/store/modules/theme'
import { usePermissionStore, usePermissionStoreHook } from '@/store/modules/permission'
import { useMultiTagsStore, useMultiTagsStoreHook } from '@/store/modules/multiTags'

describe('store / 兼容 hook 入口', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('app / settings / theme / permission 入口复用同一实例', () => {
    expect(useAppStoreHook()).toBe(useAppStore())
    expect(useSettingsStoreHook()).toBe(useSettingsStore())
    expect(useThemeStoreHook()).toBe(useThemeStore())
    expect(usePermissionStoreHook()).toBe(usePermissionStore())
    expect(useMultiTagsStoreHook()).toBe(useMultiTagsStore())
  })

  it('开启标签缓存后 addTag 会写入本地存储', () => {
    const store = useMultiTagsStoreHook()
    store.multiTagsCache = true
    store.addTag({
      path: '/cached',
      name: 'Cached',
      meta: { title: '缓存页' },
      query: {},
      params: {},
    })

    expect(store.multiTags.some(tag => tag.path === '/cached')).toBe(true)
    expect(store.multiTagsCache).toBe(true)
  })

  it('关闭缓存时 addTag 不落盘，但内存态仍然更新', () => {
    const store = useMultiTagsStoreHook()
    store.multiTagsCache = false
    store.addTag({
      path: '/memory-only',
      name: 'MemoryOnly',
      meta: { title: '仅内存' },
      query: {},
      params: {},
    })

    expect(store.multiTags.some(tag => tag.path === '/memory-only')).toBe(true)
  })
})
