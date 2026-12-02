/**
 * 路由引擎入口（business 层）
 *
 * 整合五层能力（详见 docs/permission/flow.md）：
 * 1. 静态路由 import.meta.glob 自动扫描（排除 remaining）
 * 2. 动态路由：getAsyncRoutes → addAsyncRoutes 组件映射 → initRouter 缓存 → handleAsyncRoutes 防重
 * 3. addPathMatch 后置全匹配 404（避免刷新动态页误跳 404）
 * 4. 守卫：beforeEach（403 / keepAlive 调度 / 刷新回填标签）、afterEach、resetRouter
 * 5. 产出 constantRoutes / constantMenus / remainingPaths 供组件 A 消费
 *
 * 纯函数拆分在 src/router/utils/{tree,permission,asyncRoutes,alive}.ts，本文件只做组装，
 * 持有唯一的 router 实例（纯函数模块禁止反向 import 本文件）。
 */
import {
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type Router,
  type RouteRecordRaw,
} from 'vue-router'
import type { RouteVO } from '@/types/api'
import type { AsyncRouteDTO, ResolvedAsyncRoute } from '@/types/permission'
import { getAsyncRoutes } from '@/api/routes'
import { getToken } from '@/utils/auth'
import { storageLocal } from '@/utils/storage'
import { useUserStore } from '@/store/modules/user'
import { usePermissionStore } from '@/store/modules/permission'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import {
  ascending,
  buildHierarchyTree,
  filterTree,
  findRouteByPath,
  formatFlatteningRoutes,
  formatTwoStageRoutes,
} from './utils/tree'
import { filterNoPermissionTree as filterByRoles } from './utils/permission'
import { addAsyncRoutes } from './utils/asyncRoutes'
import { handleAliveRoute } from './utils/alive'
import type { StaticRouteModules } from './types'

/** 动态路由组件加载器（component 字符串 → 懒加载函数），供 addAsyncRoutes 注入 */
const viewModules: Record<string, () => Promise<unknown>> = import.meta.glob(
  '/src/views/**/*.{vue,tsx}',
)

/** 静态路由模块扫描（eager，排除 remaining） */
const staticModules: StaticRouteModules = import.meta.glob(
  [
    '/src/router/modules/**/*.ts',
    '!/src/router/modules/**/remaining.ts',
    '!/src/router/modules/**/placeholders.ts',
    '!/src/router/modules/**/resolve.ts',
  ],
  { eager: true },
)

/** 原始静态路由（扁平化模块 default 导出） */
const rawStaticRoutes: RouteRecordRaw[] = Object.values(staticModules).flatMap(mod => {
  const value = mod.default
  return Array.isArray(value) ? value : [value]
})

/** 排序 + 层级 + 拍平 + 二级格式化后的可注册静态路由 */
export const constantRoutes: RouteRecordRaw[] = formatTwoStageRoutes(
  formatFlatteningRoutes(
    buildHierarchyTree(ascending(rawStaticRoutes as unknown as ResolvedAsyncRoute[])),
  ),
) as unknown as RouteRecordRaw[]

/** 用于渲染菜单的静态路由（保持原始层级，经 showLink 过滤） */
export const constantMenus: ResolvedAsyncRoute[] = filterTree(
  ascending(rawStaticRoutes as unknown as ResolvedAsyncRoute[]),
)

/** remaining 路由（登录/重定向，不进菜单） */
const remainingModules: StaticRouteModules = import.meta.glob('/src/router/modules/remaining.ts', {
  eager: true,
})
const remainingRoutes: RouteRecordRaw[] = Object.values(remainingModules).flatMap(mod => {
  const value = mod.default
  return Array.isArray(value) ? value : [value]
})

/** 不参与菜单的路由路径 */
export const remainingPaths: string[] = remainingRoutes.map(route => route.path)

/** 历史模式：hash / web（由环境变量决定） */
function resolveHistory() {
  const mode = import.meta.env.VITE_ROUTER_HISTORY ?? 'web'
  return mode === 'hash' ? createWebHashHistory() : createWebHistory()
}

/** 创建路由实例 */
export const router: Router = createRouter({
  history: resolveHistory(),
  routes: constantRoutes.concat(remainingRoutes),
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

/** 动态路由缓存 key（localStorage） */
const ASYNC_ROUTES_CACHE_KEY = 'z-admin-async-routes'

/** 白名单（无需登录即可访问） */
const WHITE_LIST = ['/login']

/**
 * ResolvedAsyncRoute → RouteVO：写 store 时去掉组件函数（菜单渲染不需要 component）。
 * 用结构化字段逐个拷贝，避免把函数带进 store 的响应式对象。
 */
function toRouteVO(route: ResolvedAsyncRoute): RouteVO {
  const vo: RouteVO = {
    id: route.id,
    path: route.path,
    name: route.name,
    parentId: route.parentId,
    redirect: route.redirect,
    meta: route.meta,
  }
  if (route.component && typeof route.component === 'string') vo.component = route.component
  if (route.children?.length) vo.children = route.children.map(toRouteVO)
  return vo
}

/** 写入菜单数据到 store（页面级角色过滤 + 固定标签同步） */
function applyMenus(routes: ResolvedAsyncRoute[]): void {
  const userStore = useUserStore()
  const permissionStore = usePermissionStore()
  const multiTagsStore = useMultiTagsStore()

  const allowed = filterByRoles(routes, userStore.roles)
  permissionStore.handleWholeMenus(allowed.map(toRouteVO))
  multiTagsStore.syncWithRoutes(permissionStore.wholeMenus)
}

/**
 * 注册动态路由到 router（防重 + 升序 + 同步菜单）。
 *
 * 动态页面统一挂到根布局（path '/'）的 children 下并整体重新注册根路由，
 * 保证页面渲染时带布局外壳；不做顶级平铺注册（会导致页面脱离框架全屏渲染）。
 * @param routes 后端 DTO（component 为字符串）
 */
function handleAsyncRoutes(routes: AsyncRouteDTO[]): void {
  if (routes.length === 0) {
    applyMenus([])
    return
  }
  const resolved = addAsyncRoutes(routes, viewModules)
  const root = router.getRoutes().find(route => route.path === '/')

  if (root) {
    const nestedChildren = root.children as unknown as RouteRecordRaw[]
    const nestedPaths = new Set(nestedChildren.map(child => child.path))
    for (const item of formatFlatteningRoutes(resolved)) {
      const name = item.name
      if (typeof name === 'string' && router.hasRoute(name)) continue
      if (nestedPaths.has(item.path)) continue
      nestedChildren.push({ ...item } as unknown as RouteRecordRaw)
    }
    // 重新注册根路由，使新增 children 生效（与上游参考做法一致）
    router.addRoute(root)
  }
  applyMenus(resolved)
}

/** 追加全匹配 404（必须在动态路由注册完成后调用） */
function addPathMatch(): void {
  if (router.hasRoute('PageNotFound')) return
  router.addRoute({
    path: '/:pathMatch(.*)*',
    name: 'PageNotFound',
    component: viewModules['/src/views/error/404.vue'],
    meta: { title: '404', showLink: false },
  })
}

/**
 * initRouter 单例 Promise（P2 遗留 #1 修复）。
 *
 * 并发调用共享同一次初始化：刷新瞬间多导航（守卫 + 标签回填）只发一次路由请求。
 * Promise 在结算（成功/失败）后释放标志——防重仅针对"进行中"的初始化，
 * 不影响退出登录 resetRouter 后重新初始化、以及切角色后调用 initRouter 按新角色重算菜单。
 */
let initRouterPromise: Promise<Router> | null = null

/** 初始化路由：优先用本地缓存，否则请求后端；进行中调用防重 */
function initRouter(): Promise<Router> {
  // 静态菜单接线（确定性同步组装，置于单例 Promise 之外、applyMenus 之前）：
  // handleWholeMenus 按 constantMenus + 动态路由合并生成侧边栏 wholeMenus，
  // 不接线则首页/权限演示等静态项不进菜单。幂等：重复初始化时重复写入相同数据无害。
  usePermissionStore().setConstantMenus(constantMenus.map(toRouteVO))
  if (initRouterPromise) return initRouterPromise
  const cached = storageLocal.getItem<AsyncRouteDTO[]>(ASYNC_ROUTES_CACHE_KEY)
  const applyAndResolve = (dto: AsyncRouteDTO[]): Router => {
    handleAsyncRoutes(dto)
    addPathMatch()
    return router
  }
  const task: Promise<Router> =
    cached && cached.length > 0
      ? Promise.resolve(applyAndResolve(cached))
      : getAsyncRoutes().then(({ data }) => {
          const dto = (data ?? []) as AsyncRouteDTO[]
          storageLocal.setItem(ASYNC_ROUTES_CACHE_KEY, dto)
          return applyAndResolve(dto)
        })
  initRouterPromise = task.finally(() => {
    initRouterPromise = null
  })
  return initRouterPromise
}

/** 记录已加载页面（进度条用） */
const loadedPaths = new Set<string>()

/** 路由前置守卫：鉴权 / 403 / keepAlive 调度 / 刷新回填标签 */
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  const permissionStore = usePermissionStore()
  const multiTagsStore = useMultiTagsStore()
  const token = getToken()?.accessToken

  // 页面级角色校验：命中 meta.roles 且非超管、无交集 → 403
  const roles = to.meta.roles as string[] | undefined
  if (roles?.length && !userStore.roles.includes('*:*:*')) {
    const hasIntersection = roles.some(role => userStore.roles.includes(role))
    if (!hasIntersection) {
      next({ path: '/403' })
      return
    }
  }

  // keepAlive 调度：进入页面时 add，刷新（from 无 name）时先删后加
  const name = to.name as string | undefined
  if (to.meta.keepAlive && name) {
    handleAliveRoute(name, 'add', {
      cacheOperate: payload => permissionStore.cacheOperate(payload.mode, payload.name),
      scheduleRefresh: (task, ms) => window.setTimeout(task, ms),
    })
    if (!from.name) {
      handleAliveRoute(name, 'refresh', {
        cacheOperate: payload => permissionStore.cacheOperate(payload.mode, payload.name),
        scheduleRefresh: (task, ms) => window.setTimeout(task, ms),
      })
    }
  }

  // 已登录访问白名单 → 回首页
  if (token && WHITE_LIST.includes(to.path)) {
    next({ path: '/welcome' })
    return
  }

  // 未登录：白名单放行，其余跳登录
  if (!token) {
    if (WHITE_LIST.includes(to.path)) next()
    else next({ path: '/login' })
    return
  }

  // 已登录首次进入（菜单未初始化）：初始化动态路由，刷新后重试当前跳转
  if (permissionStore.wholeMenus.length === 0 && to.path !== '/login') {
    initRouter().then(() => {
      // 刷新回填标签：当前路由写入标签页
      const tag = findRouteByPath(
        to.path,
        permissionStore.wholeMenus as unknown as ResolvedAsyncRoute[],
      )
      if (tag) multiTagsStore.addTag({ path: tag.path, name: tag.name, meta: tag.meta })
      if (!to.name) router.push(to.fullPath)
    })
    next()
    return
  }

  next()
})

/** 路由后置守卫：记录已加载路径 */
router.afterEach(to => {
  loadedPaths.add(to.path)
})

/** 重置路由（退出登录）：清空动态路由，仅保留静态 + remaining */
export function resetRouter(): void {
  router.getRoutes().forEach(route => {
    if (
      !constantRoutes.some(c => c.name === route.name) &&
      !remainingRoutes.some(r => r.name === route.name)
    ) {
      const name = route.name
      if (typeof name === 'string' && router.hasRoute(name)) router.removeRoute(name)
    }
  })
  usePermissionStore().$reset?.()
  loadedPaths.clear()
}

export { initRouter, handleAsyncRoutes, addPathMatch }
export default router
