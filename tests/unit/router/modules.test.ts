/**
 * 静态路由模块：路径/名称/懒加载器必须可用。
 * 这些模块由 glob 自动注册，一旦某个 component 解析成 undefined，
 * 表现是"菜单点进去白屏"，构建期不报错，只能靠测试兜住。
 */
import { describe, expect, it } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'
import demoRoute from '@/router/modules/demo'
import errorRoutes from '@/router/modules/error'
import homeRoute from '@/router/modules/home'
import permissionRoute from '@/router/modules/permission'
import remainingRoutes from '@/router/modules/remaining'
import { resolveLayout, resolveView } from '@/router/modules/resolve'
import { LayoutPlaceholder } from '@/router/modules/placeholders'

const tree: RouteRecordRaw[] = [
  homeRoute,
  permissionRoute,
  demoRoute,
  ...errorRoutes,
  ...remainingRoutes,
]

/** 深度遍历路由树 */
function walk(routes: RouteRecordRaw[], visit: (route: RouteRecordRaw) => void): void {
  for (const route of routes) {
    visit(route)
    if (route.children?.length) walk(route.children as RouteRecordRaw[], visit)
  }
}

const allRoutes: RouteRecordRaw[] = []
walk(tree, route => allRoutes.push(route))

describe('router / 静态路由模块', () => {
  it('每个节点都有路径，菜单页都有标题', () => {
    expect(allRoutes.length).toBeGreaterThan(10)
    const noTitle = allRoutes
      // /redirect 是刷新中转页（含通配子路由），本来就不出现在菜单里
      .filter(
        route =>
          !route.meta?.title && route.meta?.hideTag !== true && !route.path.startsWith('/redirect'),
      )
      .map(route => route.path)
    expect(noTitle).toEqual([])
    for (const route of allRoutes) {
      expect(route.path.startsWith('/')).toBe(true)
    }
  })

  it('路由名称不重复（keep-alive 与 addRoute 都按 name 匹配）', () => {
    const names = allRoutes.map(r => r.name).filter((n): n is string => typeof n === 'string')
    expect(new Set(names).size).toBe(names.length)
  })

  // 逐个真实 import 全部视图，v8 覆盖率插桩下会明显变慢，单独放宽超时
  it('每个 component 都能解析出可用的懒加载器或组件', async () => {
    const missing: string[] = []
    for (const route of allRoutes) {
      const component = route.component as unknown
      if (!component) {
        missing.push(route.path)
        continue
      }
      if (typeof component === 'function') {
        const loaded = await (component as () => Promise<unknown>)()
        if (!loaded) missing.push(route.path)
      }
    }
    expect(missing).toEqual([])
  }, 30_000)

  it('首页 /welcome 常驻不可关闭', () => {
    const welcome = allRoutes.find(r => r.path === '/welcome')
    expect(welcome?.meta?.affix).toBe(true)
    expect(welcome?.meta?.fixedTag).toBe(true)
  })

  it('多级路由保留三层结构（菜单要能看出层级）', () => {
    const nested = allRoutes.find(r => r.path === '/demo/nested')
    expect(nested?.meta?.showParent).toBe(true)
    expect(nested?.children?.[0].path).toBe('/demo/nested/level2')
    expect(nested?.children?.[0].children?.[0].path).toBe('/demo/nested/level2/level3')
  })

  it('全屏错误页不进入菜单', () => {
    for (const path of ['/403', '/404', '/500']) {
      expect(allRoutes.find(r => r.path === path)?.meta?.showLink).toBe(false)
    }
  })

  it('resolveView 未命中时回退占位组件', () => {
    const fallback = { name: 'Fallback' }
    expect(resolveView('not-exists/nowhere', fallback)).toBe(fallback)
    expect(typeof resolveLayout(LayoutPlaceholder)).toBe('function')
  })
})
