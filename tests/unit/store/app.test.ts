import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAppStore } from '@/store/modules/app'

describe('app store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('初始状态为侧边栏展开的桌面端', () => {
    const store = useAppStore()
    expect(store.sidebar.opened).toBe(true)
    expect(store.sidebar.withoutAnimation).toBe(false)
    expect(store.device).toBe('desktop')
    expect(store.viewportSize).toEqual({ width: 1920, height: 1080 })
  })

  it('toggleSidebar 切换展开状态', () => {
    const store = useAppStore()
    store.toggleSidebar()
    expect(store.sidebar.opened).toBe(false)
    store.toggleSidebar()
    expect(store.sidebar.opened).toBe(true)
  })

  it('setSidebarOpened 与 setClickCollapse 分别更新', () => {
    const store = useAppStore()
    store.setSidebarOpened(false)
    store.setClickCollapse(true)
    expect(store.sidebar.opened).toBe(false)
    expect(store.sidebar.isClickCollapse).toBe(true)
  })

  it('setDevice 与 setViewportSize 更新运行时状态', () => {
    const store = useAppStore()
    store.setDevice('mobile')
    store.setViewportSize(375, 667)
    expect(store.device).toBe('mobile')
    expect(store.viewportSize).toEqual({ width: 375, height: 667 })
  })
})
