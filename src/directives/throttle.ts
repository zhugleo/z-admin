/**
 * v-throttle 节流指令
 *
 * 固定时间窗口内最多执行一次，默认 click / 300ms / 窗口两端都执行。
 *
 *   <Button v-throttle="onSubmit">提交</Button>
 *   <Button v-throttle:1000="onSubmit">提交</Button>
 *   <div v-throttle="{ handler: onScroll, event: 'scroll', wait: 200 }">
 *   <Button v-throttle="{ handler: onNext, leading: false, trailing: true }">下一步</Button>
 *
 * leading: false → 窗口起点不执行（适合「停下才处理」的滚动场景）；
 * trailing: false → 窗口末尾不补执行（适合「按下立即响应」的连续点击）。
 */
import { throttle } from '@/utils/fn'
import { createEventDirective } from './event'
import type { EventBinding } from './event'

/** v-throttle 扩展配置 */
export interface ThrottleOptions {
  /** 窗口起点是否执行（默认 true） */
  leading?: boolean
  /** 窗口末尾是否补执行最后一次（默认 true） */
  trailing?: boolean
}

/** v-throttle 绑定值类型 */
export type ThrottleBinding = EventBinding<ThrottleOptions>

export const throttleDirective = createEventDirective<ThrottleOptions>({
  name: 'throttle',
  defaultWait: 300,
  create: (handler, wait, extra) =>
    throttle(handler, wait, { leading: extra.leading, trailing: extra.trailing }),
})
