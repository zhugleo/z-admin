/**
 * asyncRoutes 纯函数模块（business 层，零 router 实例依赖）
 *
 * 负责把后端下发的动态路由 DTO 映射为 vue-router 可注册的本地路由：
 * - component 字符串 → import.meta.glob 扫描到的组件加载器
 * - 补 redirect（取首个子级 path）、补 name（加 Parent 后缀避免父子重名）
 * - 注入 meta.backstage = true 标识后端路由
 *
 * iframe 渲染由 lay-content 统一按 meta.frameSrc 处理，本模块只透传 meta，
 * 不注入容器组件（此前注入的 layout/frame.vue 从未被渲染，已清理）。
 *
 * 组件模块表通过参数注入，函数不 import 任何页面（符合 ADR 0004 R2：
 * router 对页面组件的加载走 import.meta.glob + 字符串映射，非静态 import）。
 */
import type { AsyncRouteDTO, ResolvedAsyncRoute, RouteComponentModules } from '@/types/permission'

/**
 * 把后端动态路由 DTO 映射为本地可注册路由（递归，返回新对象，不改入参）。
 *
 * @param routes 后端下发的动态路由树
 * @param modules import.meta.glob 扫描 views 得到的组件模块表（注入）
 */
export function addAsyncRoutes(
  routes: AsyncRouteDTO[],
  modules: RouteComponentModules,
): ResolvedAsyncRoute[] {
  return routes.map(route => {
    const meta = { ...route.meta, backstage: true }
    const resolved: ResolvedAsyncRoute = {
      id: route.id,
      path: route.path,
      name: route.name,
      parentId: route.parentId,
      redirect: route.redirect,
      meta,
    }

    // 有 children 且无 redirect：取首个子级 path 兜底
    if (route.children?.length && !resolved.redirect) {
      resolved.redirect = route.children[0].path
    }
    // 有 children 且无 name：取首个子级 name + Parent 后缀（避免父子重名导致重定向失效）
    if (route.children?.length && !resolved.name) {
      resolved.name = `${route.children[0].name}Parent`
    }

    // component 映射：按 component 字符串或 path 匹配本地组件；
    // frameSrc 页面由 lay-content 直接渲染 iframe，这里的 component 不会被用到
    const keys = Object.keys(modules)
    const keyword = route.component ?? route.path
    const matchedKey = keys.find(key => key.includes(keyword))
    resolved.component = matchedKey ? modules[matchedKey] : undefined

    if (route.children?.length) {
      resolved.children = addAsyncRoutes(route.children, modules)
    }
    return resolved
  })
}
