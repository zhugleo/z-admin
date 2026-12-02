/**
 * 权限演示静态路由（P3 T8，进入菜单）
 *
 * 走 staticModules glob 扫描自动注册，无需手工接线。
 * component 走 resolveView：glob 命中 src/views/permission/index.vue 则懒加载真实页面，
 * 未命中时降级占位组件（与 welcome 同一套约定）。
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveLayout, resolveView } from './resolve'
import { LayoutPlaceholder, PermissionPage } from './placeholders'

const permissionRoute: RouteRecordRaw = {
  path: '/permission',
  name: 'Permission',
  component: resolveLayout(LayoutPlaceholder),
  redirect: '/permission/page',
  meta: { title: '权限演示', icon: 'ivu/ios-key-outline', rank: 3 },
  children: [
    {
      path: '/permission/page',
      name: 'PermissionPage',
      component: resolveView('permission/index', PermissionPage),
      meta: {
        title: '权限演示',
        keepAlive: true,
        // hasAuth 的数据源（路由声明式按钮权限）；与账号 permissions 无关，演示不串源
        auths: ['permission:page:view', 'permission:btn:add', 'permission:btn:edit'],
      },
    },
  ],
}

export default permissionRoute
