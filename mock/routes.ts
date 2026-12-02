/**
 * 动态路由 Mock 数据
 *
 * 字段与权限契约 AsyncRouteDTO / RouteVO 一致，meta 覆盖菜单渲染常用字段。
 */
import type { ApiResponse, RouteVO } from '@/types/api'
import { mockDelay, mockOk } from './index'

/** 后端下发的动态路由树 */
const asyncRoutes: RouteVO[] = [
  {
    id: 1,
    path: '/system',
    name: 'System',
    redirect: '/system/user',
    // 图标名对应 view-ui-plus 的 ionicons 类名（ivu-icon-ios-settings），经 ReIcon 的 ivu/ 前缀渲染，
    // 写错会静默退化成首字占位方块，见 MenuIcon 的 dev 告警；完整协议见 docs/design/icon.md
    meta: { title: '系统管理', icon: 'ivu/ios-settings', rank: 2, showLink: true },
    children: [
      {
        id: 2,
        parentId: 1,
        path: '/system/user',
        name: 'SystemUser',
        component: 'system/user/index',
        meta: {
          title: '用户管理',
          icon: 'ivu/ios-person-outline',
          keepAlive: true,
          // 演示「后端可给页面下发默认固定标签」：首次成为标签时按此初始化。
          // 用户在标签右键取消固定后，该意图会持久覆盖这里的默认值（见 multiTags store）。
          fixedTag: true,
          auths: ['system:user:list'],
        },
      },
      {
        id: 3,
        parentId: 1,
        path: '/system/role',
        name: 'SystemRole',
        component: 'system/role/index',
        // roles 演示：仅 admin 可见，权限示例页切角色后菜单实时过滤（守卫直链拦截到 403）
        meta: {
          title: '角色管理',
          icon: 'ivu/ios-lock-outline',
          keepAlive: true,
          auths: ['system:role:list'],
          roles: ['admin'],
        },
      },
    ],
  },
  {
    id: 4,
    path: '/about',
    name: 'About',
    component: 'about/index',
    meta: {
      title: '关于',
      icon: 'ivu/ios-information-circle',
      showLink: true,
      keepAlive: true,
      rank: 9,
    },
  },
]

/** 模拟获取动态路由 */
export function mockGetAsyncRoutes(): Promise<ApiResponse<RouteVO[]>> {
  return mockDelay(mockOk(asyncRoutes))
}
