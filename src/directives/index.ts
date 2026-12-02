/**
 * 全局指令统一注册入口
 *
 * 用法：
 *   import { setupDirectives } from '@/directives'
 *   setupDirectives(app)
 *
 * 内置指令：
 *   v-auth     按路由 meta.auths 校验，无权限隐藏元素
 *   v-perms    按账号 permissions 校验，无权限隐藏元素
 *   v-debounce 事件防抖（默认 click / 300ms）
 *   v-throttle 事件节流（默认 click / 300ms）
 *   v-copy     点击复制文本
 *   v-longpress 长按触发（默认 800ms）
 *
 * 完整示例见「组件示例 → 指令示例」页面（views/demo/directives-demo.vue）。
 */
import type { App } from 'vue'
import { authDirective, permsDirective } from './auth'
import { debounceDirective } from './debounce'
import { throttleDirective } from './throttle'
import { copyDirective } from './copy'
import { longpressDirective } from './longpress'

/** 向应用实例注册全部全局指令 */
export function setupDirectives(app: App): void {
  app.directive('auth', authDirective)
  app.directive('perms', permsDirective)
  app.directive('debounce', debounceDirective)
  app.directive('throttle', throttleDirective)
  app.directive('copy', copyDirective)
  app.directive('longpress', longpressDirective)
}

export {
  authDirective,
  permsDirective,
  debounceDirective,
  throttleDirective,
  copyDirective,
  longpressDirective,
}
export type { DebounceBinding, DebounceOptions } from './debounce'
export type { ThrottleBinding, ThrottleOptions } from './throttle'
export type { CopyBinding, CopyOptions } from './copy'
export type { LongPressBinding, LongPressOptions } from './longpress'
