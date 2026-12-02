/**
 * remaining 路由（登录、重定向等，不进入菜单）
 * 由 index.ts 扫描时排除，不参与 constantMenus 菜单派生。
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveLayout, resolveView } from './resolve'
import { LayoutPlaceholder, LoginPage } from './placeholders'

const remainingRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: resolveView('login/index', LoginPage),
    meta: { title: '登录', showLink: false },
  },
  {
    path: '/redirect',
    component: resolveLayout(LayoutPlaceholder),
    // hideTag：刷新中转页会短暂成为当前路由，若照常记标签会留下一个「加载中...」僵尸标签
    meta: { title: '加载中...', showLink: false, hideTag: true },
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: resolveView('layout/redirect', LayoutPlaceholder),
      },
    ],
  },
]

export default remainingRoutes
