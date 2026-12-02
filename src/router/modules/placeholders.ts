/**
 * 静态路由降级组件
 *
 * 当组件 A 的 layout / 页面（views/**）尚未落盘时，import.meta.glob 扫不到对应文件，
 * 用内联占位组件保证骨架可编译、可运行、路由可跳转。组件 A 落地后 glob 命中真实文件，
 * 占位组件自动失效（无需改路由定义）。
 */
/* eslint-disable vue/one-component-per-file -- 占位组件集中于此，组件 A 落地后即失效 */
import { defineComponent, h } from 'vue'

/** 生成一个简单的文本占位页 */
function placeholder(title: string) {
  return defineComponent({
    name: `Placeholder${title.replace(/\W/g, '')}`,
    setup() {
      return () => h('div', { class: 'p-8 text-lg' }, `${title}（占位页）`)
    },
  })
}

/** 布局外壳占位（组件 A 的 layout/index.vue 未落盘时使用） */
export const LayoutPlaceholder = defineComponent({
  name: 'LayoutPlaceholder',
  setup(_props, { slots }) {
    return () => h('div', { class: 'min-h-full' }, slots.default?.())
  },
})

export const WelcomePage = placeholder('首页')
export const LoginPage = placeholder('登录')
export const PermissionPage = placeholder('权限演示')
export const NotFoundPage = placeholder('404')
export const ForbiddenPage = placeholder('403')
export const ServerErrorPage = placeholder('500')

/** 通用占位页工厂：路由 fallback 可按标题直接生成 */
export const Placeholder = placeholder
