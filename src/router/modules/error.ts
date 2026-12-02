/**
 * 错误页静态路由（全屏错误页，不进入菜单）
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveView } from './resolve'
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from './placeholders'

const errorRoutes: RouteRecordRaw[] = [
  {
    path: '/403',
    name: 'Forbidden',
    component: resolveView('error/403', ForbiddenPage),
    meta: { title: '403', showLink: false },
  },
  {
    path: '/404',
    name: 'NotFound',
    component: resolveView('error/404', NotFoundPage),
    meta: { title: '404', showLink: false },
  },
  {
    path: '/500',
    name: 'ServerError',
    component: resolveView('error/500', ServerErrorPage),
    meta: { title: '500', showLink: false },
  },
]

export default errorRoutes
