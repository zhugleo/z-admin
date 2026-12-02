/**
 * 个人中心静态路由：只从账号下拉进入，不在侧栏菜单露出。
 * 挂到根布局的方式与其他静态页一致（由 index.ts 的 formatTwoStageRoutes 收编）。
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveView } from './resolve'
import { Placeholder } from './placeholders'

const profileRoute: RouteRecordRaw = {
  path: '/user/profile',
  name: 'UserProfile',
  component: resolveView('user/profile/index', Placeholder('个人中心')),
  meta: { title: '个人中心', showLink: false },
}

export default profileRoute
