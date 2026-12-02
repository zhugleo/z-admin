/**
 * permission store：动态路由与菜单派生数据
 *
 * 本 store 只持有路由数据并提供基础组装动作；
 * 角色过滤 / 权限判定由权限路由层的引擎负责，不在数据层重复实现。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { RouteVO } from '@/types/api'

/** 缓存操作模式 */
export type CacheOperateMode = 'add' | 'delete' | 'refresh'

/** 缓存操作入参（对象形式，权限层联调约定） */
export interface CacheOperateOptions {
  mode: CacheOperateMode
  name: string
}

/** 按 rank 升序排序（缺省 rank 视为 0） */
function byRank(routes: RouteVO[]): RouteVO[] {
  return [...routes].sort((a, b) => (a.meta.rank ?? 0) - (b.meta.rank ?? 0))
}

/** 路由树扁平化为一维数组 */
function flatten(routes: RouteVO[]): RouteVO[] {
  const result: RouteVO[] = []
  const walk = (list: RouteVO[]): void => {
    list.forEach(route => {
      result.push(route)
      if (route.children) walk(route.children)
    })
  }
  walk(routes)
  return result
}

/** permission store（setup 写法） */
export const usePermissionStore = defineStore('permission', () => {
  const constantMenus = ref<RouteVO[]>([])
  const wholeMenus = ref<RouteVO[]>([])
  const flatteningRoutes = ref<RouteVO[]>([])
  const cachePageList = ref<string[]>([])

  /** 设置静态路由菜单 */
  function setConstantMenus(routes: RouteVO[]): void {
    constantMenus.value = routes
  }

  /** 合并静态 + 动态路由，生成菜单与扁平路由 */
  function handleWholeMenus(routes: RouteVO[]): void {
    const merged = byRank([...constantMenus.value, ...routes])
    wholeMenus.value = merged
    flatteningRoutes.value = flatten(merged)
  }

  /** 操作页面缓存白名单（兼容对象入参与双参数两种调用形式） */
  function cacheOperate(
    modeOrOptions: CacheOperateMode | CacheOperateOptions,
    maybeName?: string,
  ): void {
    const mode = typeof modeOrOptions === 'string' ? modeOrOptions : modeOrOptions.mode
    const name = typeof modeOrOptions === 'string' ? (maybeName ?? '') : modeOrOptions.name
    if (mode === 'add') {
      if (name && !cachePageList.value.includes(name)) cachePageList.value.push(name)
      return
    }
    cachePageList.value = cachePageList.value.filter(item => item !== name)
  }

  /** 清理已不在扁平路由中的缓存项 */
  function clearCache(): void {
    const names = new Set(flatteningRoutes.value.map(route => route.name))
    cachePageList.value = cachePageList.value.filter(name => names.has(name))
  }

  return {
    constantMenus,
    wholeMenus,
    flatteningRoutes,
    cachePageList,
    setConstantMenus,
    handleWholeMenus,
    /** 权限层联调别名：与 handleWholeMenus 同义 */
    setWholeMenus: handleWholeMenus,
    cacheOperate,
    clearCache,
    /** 权限层联调别名：与 clearCache 同义 */
    clearAllCachePage: clearCache,
  }
})

/** 兼容旧代码的 hook 入口 */
export function usePermissionStoreHook(): ReturnType<typeof usePermissionStore> {
  return usePermissionStore()
}
