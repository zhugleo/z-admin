/**
 * tree 纯函数模块
 *
 * 负责路由树的排序、拍平、二级格式化、过滤与查找。
 * 全部为纯函数：不修改入参、不依赖 router/store、无副作用，可独立单测。
 * 详见 docs/permission/flow.md §4。
 */
import type { ResolvedAsyncRoute } from '@/types/permission'

/** 判断路由是否需要自动补 rank（顶级且 rank 缺失，或 rank=0 但不是首页） */
function needsAutoRank(route: ResolvedAsyncRoute): boolean {
  const hasParent = route.parentId !== undefined && route.parentId !== null && route.parentId !== ''
  if (hasParent) return false
  const rank = route.meta.rank
  const isHome = route.name === 'Home' || route.path === '/'
  return rank === undefined || rank === null || (rank === 0 && !isHome)
}

/** 按 meta.rank 升序排序；缺失时按索引自动补齐（首页恒在第一位） */
export function ascending(routes: ResolvedAsyncRoute[]): ResolvedAsyncRoute[] {
  return routes
    .map((route, index) =>
      needsAutoRank(route) ? { ...route, meta: { ...route.meta, rank: index + 2 } } : route,
    )
    .sort((a, b) => (a.meta.rank ?? 0) - (b.meta.rank ?? 0))
}

/** 过滤 meta.showLink === false 的菜单项（递归，返回新树） */
export function filterTree(routes: ResolvedAsyncRoute[]): ResolvedAsyncRoute[] {
  return routes
    .filter(route => route.meta.showLink !== false)
    .map(route =>
      route.children?.length ? { ...route, children: filterTree(route.children) } : route,
    )
}

/**
 * 裁掉没有子项的目录（目录下无可见菜单时不显示）。
 * 注意：这里只裁 children 为空的目录，子节点仍用 filterTree 过滤，与参考工程语义一致。
 */
export function filterChildrenTree(routes: ResolvedAsyncRoute[]): ResolvedAsyncRoute[] {
  return routes
    .filter(route => !route.children || route.children.length !== 0)
    .map(route =>
      route.children?.length ? { ...route, children: filterTree(route.children) } : route,
    )
}

/** 多维路由树拍平成一维数组（保留 children 供 formatTwoStageRoutes 重建） */
export function formatFlatteningRoutes(routes: ResolvedAsyncRoute[]): ResolvedAsyncRoute[] {
  const flat: ResolvedAsyncRoute[] = []
  const walk = (list: ResolvedAsyncRoute[]): void => {
    for (const route of list) {
      flat.push({ ...route })
      if (route.children?.length) walk(route.children)
    }
  }
  walk(routes)
  return flat
}

/**
 * 一维路由数组转成"根 + 二级 children"结构。
 * keep-alive 仅支持二级缓存，三级及以上需拍平到此结构（ADR / flow.md §3.2）。
 */
export function formatTwoStageRoutes(routes: ResolvedAsyncRoute[]): ResolvedAsyncRoute[] {
  const result: ResolvedAsyncRoute[] = []
  for (const route of routes) {
    if (route.path === '/') {
      result.push({ ...route, children: [] })
    } else if (result.length > 0) {
      result[0].children?.push({ ...route })
    }
  }
  return result
}

/** 注入层级信息（id / parentId），返回新树；已有 id 保留 */
export function buildHierarchyTree(
  routes: ResolvedAsyncRoute[],
  parentId: string | number | null = null,
): ResolvedAsyncRoute[] {
  return routes.map((route, index) => {
    const id = route.id ?? index
    const node: ResolvedAsyncRoute = {
      ...route,
      id,
      parentId: route.parentId ?? parentId,
    }
    if (route.children?.length) node.children = buildHierarchyTree(route.children, id)
    return node
  })
}

/** 深度优先查找 path 对应的路由 */
export function findRouteByPath(
  path: string,
  routes: ResolvedAsyncRoute[],
): ResolvedAsyncRoute | undefined {
  for (const route of routes) {
    if (route.path === path) return route
    if (route.children?.length) {
      const found = findRouteByPath(path, route.children)
      if (found) return found
    }
  }
  return undefined
}

/**
 * 获取到达目标 path 的父级 path 集合（不含目标自身）。
 * 约定：未找到或目标是顶级路由时返回空数组。
 */
export function getParentPaths(
  targetPath: string,
  routes: ResolvedAsyncRoute[],
  parents: string[] = [],
): string[] {
  for (const route of routes) {
    if (route.path === targetPath) return [...parents]
    if (route.children?.length) {
      const found = getParentPaths(targetPath, route.children, [...parents, route.path])
      if (found.length) return found
    }
  }
  return []
}
