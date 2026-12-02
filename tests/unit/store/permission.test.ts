import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePermissionStore } from '@/store/modules/permission'
import type { RouteVO } from '@/types/api'

function route(name: string, rank = 0, children?: RouteVO[]): RouteVO {
  return { id: name, name, path: `/${name}`, meta: { rank }, children }
}

describe('permission store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('setConstantMenus 写入静态菜单', () => {
    const store = usePermissionStore()
    const menus = [route('home')]
    store.setConstantMenus(menus)
    expect(store.constantMenus).toEqual(menus)
  })

  it('handleWholeMenus 合并静态与动态路由并按 rank 升序', () => {
    const store = usePermissionStore()
    store.setConstantMenus([route('static', 2)])
    store.handleWholeMenus([route('dynamic', 1)])
    expect(store.wholeMenus.map(r => r.name)).toEqual(['dynamic', 'static'])
  })

  it('handleWholeMenus 扁平化嵌套路由', () => {
    const store = usePermissionStore()
    store.handleWholeMenus([route('parent', 1, [route('child', 2)])])
    expect(store.flatteningRoutes.map(r => r.name)).toEqual(['parent', 'child'])
  })

  it('cacheOperate add 不重复、delete 移除', () => {
    const store = usePermissionStore()
    store.cacheOperate('add', 'Home')
    store.cacheOperate('add', 'Home')
    expect(store.cachePageList).toEqual(['Home'])
    store.cacheOperate('delete', 'Home')
    expect(store.cachePageList).toEqual([])
  })

  it('clearCache 仅保留仍在扁平路由中的缓存项', () => {
    const store = usePermissionStore()
    store.handleWholeMenus([route('keep')])
    store.cacheOperate('add', 'keep')
    store.cacheOperate('add', 'stale')
    store.clearCache()
    expect(store.cachePageList).toEqual(['keep'])
  })
})
