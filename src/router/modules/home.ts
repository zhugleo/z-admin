/**
 * 首页静态路由（进入菜单）
 * component 走 glob 解析：组件 A 落地 layout/index.vue 与 views/welcome 后自动切换真实页面。
 */
import type { RouteRecordRaw } from 'vue-router'
import { resolveLayout, resolveView } from './resolve'
import { LayoutPlaceholder, WelcomePage } from './placeholders'

const HIDE_HOME = import.meta.env.VITE_HIDE_HOME === 'true'

const homeRoute: RouteRecordRaw = {
  path: '/',
  name: 'Home',
  component: resolveLayout(LayoutPlaceholder),
  redirect: '/welcome',
  meta: { title: '首页', icon: 'ivu/ios-home', rank: 0 },
  children: [
    {
      path: '/welcome',
      name: 'Welcome',
      component: resolveView('welcome/index', WelcomePage),
      // affix：常驻标签（固定第一位 / 不可关闭 / 不可取消固定 / 不计入数量上限）
      // icon 只影响标签栏图标：/welcome 是单子项折叠成叶子，菜单侧沿用父级图标
      meta: {
        title: '首页',
        icon: 'ivu/ios-home',
        showLink: !HIDE_HOME,
        fixedTag: true,
        affix: true,
      },
    },
  ],
}

export default homeRoute
