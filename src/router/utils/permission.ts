/**
 * permission 纯函数模块（business 层，但零 router/store 实例依赖）
 *
 * 负责页面级角色过滤（meta.roles 与用户 roles 的 OR 匹配）。
 * 所有外部数据（用户角色）通过参数注入，函数本身无状态、可独立单测。
 * 注意：按钮级判定（meta.auths / permissions）由 base 层 matchPermissionCodes
 * 与 business 层 usePermission 负责，不在本模块。
 */
import type { ResolvedAsyncRoute } from '@/types/permission'
import { isSuperPermission } from '@/utils/auth'
import { filterTree } from './tree'

/**
 * 判断两个集合是否存在交集（OR 语义）。
 * 参考工程语义：任一数组非数组/为空时返回 true（视为不限制）。
 * 这里用 readonly string[] 收紧类型，空 roles 视为"未限制角色"（公开）。
 */
export function isOneOfArray(
  target: readonly string[] | undefined,
  current: readonly string[],
): boolean {
  if (!target || target.length === 0) return true
  return target.some(item => current.includes(item))
}

/**
 * 按页面级 roles 递归过滤无权限路由。
 * 超管（roles 含 "*:*:*"）跳过过滤，返回全量（经 showLink 过滤后）。
 *
 * @param routes 待过滤路由树
 * @param currentRoles 当前用户角色集合（注入）
 */
export function filterNoPermissionTree(
  routes: ResolvedAsyncRoute[],
  currentRoles: readonly string[],
): ResolvedAsyncRoute[] {
  const isSuper = isSuperPermission(currentRoles)
  const filtered = routes.filter(route => {
    if (route.meta.showLink === false) return true // showLink 交给 filterTree 统一处理
    return isSuper || isOneOfArray(route.meta.roles, currentRoles)
  })
  const withChildren = filtered.map(route =>
    route.children?.length
      ? { ...route, children: filterNoPermissionTree(route.children, currentRoles) }
      : route,
  )
  // 裁掉 children 被过滤空的目录（除非目录自身有 roles 且已通过——目录通常无 roles）
  const pruned = withChildren.filter(route => {
    const hadChildren = routes.find(r => r.name === route.name)?.children?.length
    return !hadChildren || (route.children && route.children.length > 0)
  })
  return filterTree(pruned)
}
