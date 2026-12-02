/**
 * v-longpress 长按指令
 *
 * 按住元素达到指定时长才触发，默认 800ms。松手、移开、拖动超过容差都会取消；
 * 已触发长按的那次点击会被吞掉，避免「长按删除」之后再触发一遍「点击编辑」。
 *
 *   <Button v-longpress="onDelete">长按删除</Button>
 *   <Button v-longpress:1500="onDelete">长按删除</Button>
 *   <Button v-longpress="{ handler: onDelete, duration: 1000 }">长按删除</Button>
 *
 * 用 Pointer Events 统一鼠标 / 触摸 / 触控笔；移动端长按会冒出系统上下文菜单，按下期间一并拦掉。
 */
import type { Directive, DirectiveBinding } from 'vue'
import type { EventHandler } from './event'

/** 对象形态配置 */
export interface LongPressOptions {
  handler: EventHandler
  /** 触发所需按住时长（毫秒），默认 800 */
  duration?: number
  /** 允许的手指/鼠标位移（像素），超过视为拖动，默认 10 */
  tolerance?: number
}

/** 指令绑定值：处理函数或配置对象 */
export type LongPressBinding = EventHandler | LongPressOptions

const DEFAULT_DURATION = 800
const DEFAULT_TOLERANCE = 10

/** 解析后的运行参数 */
interface ResolvedLongPress {
  handler: EventHandler
  duration: number
  tolerance: number
}

/** 元素 → 运行期状态 */
interface LongPressState {
  value: LongPressBinding
  /** 上次的 arg（按住时长），变化时才重挂监听 */
  arg: string | undefined
  detach(): void
}

const states = new WeakMap<HTMLElement, LongPressState>()

/** 把 binding.arg 解析成正数毫秒；非法返回 undefined */
function parseArg(arg: string | undefined): number | undefined {
  if (!arg) return undefined
  const value = Number(arg)
  return Number.isFinite(value) && value > 0 ? value : undefined
}

/** 解析绑定值；非法写法返回 null（不接管元素行为） */
function resolve(
  value: LongPressBinding | undefined,
  arg: string | undefined,
): ResolvedLongPress | null {
  const argDuration = parseArg(arg)
  if (typeof value === 'function') {
    return {
      handler: value,
      duration: argDuration ?? DEFAULT_DURATION,
      tolerance: DEFAULT_TOLERANCE,
    }
  }
  if (value && typeof value === 'object' && typeof value.handler === 'function') {
    return {
      handler: value.handler,
      duration: argDuration ?? value.duration ?? DEFAULT_DURATION,
      tolerance: value.tolerance ?? DEFAULT_TOLERANCE,
    }
  }
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test') {
    console.warn('[v-longpress] 绑定值必须是处理函数或 { handler } 配置对象，当前收到：', value)
  }
  return null
}

/** 挂载监听，返回解绑函数 */
function bind(
  el: HTMLElement,
  getValue: () => LongPressBinding | undefined,
  arg: string | undefined,
) {
  let timer: ReturnType<typeof setTimeout> | null = null
  let startX = 0
  let startY = 0
  /** 正在按住（计时器存活） */
  let pressing = false
  /** 吞它下一次点击的守卫（长按已触发时临时挂上） */
  let clickGuard: ((event: MouseEvent) => void) | null = null
  let guardTimer: ReturnType<typeof setTimeout> | null = null

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    pressing = false
  }

  /** 摘掉点击守卫 */
  function releaseGuard(): void {
    if (clickGuard) document.removeEventListener('click', clickGuard, true)
    clickGuard = null
    if (guardTimer !== null) {
      clearTimeout(guardTimer)
      guardTimer = null
    }
  }

  /**
   * 长按触发后，松手还会补一次 click。Vue 的 @click 挂在元素自身，
   * 在元素上加捕获监听拦不住同元素上先注册的监听器 —— 只能在 document 捕获阶段
   * 抢先一步，止住这次事件继续往下走。
   */
  function swallowNextClick(): void {
    releaseGuard()
    const guard = (event: MouseEvent): void => {
      const target = event.target as Node | null
      if (!target || !(target === el || el.contains(target))) {
        releaseGuard()
        return
      }
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      releaseGuard()
    }
    clickGuard = guard
    document.addEventListener('click', guard, true)
    // 触摸端长按通常压根不产生 click，超时自摘，避免守卫常驻
    guardTimer = setTimeout(releaseGuard, 1000)
  }

  function onPointerDown(event: PointerEvent): void {
    const config = resolve(getValue(), arg)
    if (!config) return
    clearTimer()
    releaseGuard()
    pressing = true
    startX = event.clientX
    startY = event.clientY
    timer = setTimeout(() => {
      timer = null
      if (!pressing) return
      pressing = false
      swallowNextClick()
      config.handler(event)
    }, config.duration)
  }

  function onPointerMove(event: PointerEvent): void {
    if (!pressing) return
    const tolerance = resolve(getValue(), arg)?.tolerance ?? DEFAULT_TOLERANCE
    const moved = Math.hypot(event.clientX - startX, event.clientY - startY)
    // 位移超容差说明用户在拖动（滚动、滑动手势），取消本次长按
    if (moved > tolerance) clearTimer()
  }

  function onPointerEnd(): void {
    clearTimer()
  }

  /** 移动端长按会弹系统菜单，按住期间禁掉 */
  function onContextMenu(event: MouseEvent): void {
    if (pressing) event.preventDefault()
  }

  el.addEventListener('pointerdown', onPointerDown)
  el.addEventListener('pointermove', onPointerMove)
  el.addEventListener('pointerup', onPointerEnd)
  el.addEventListener('pointercancel', onPointerEnd)
  el.addEventListener('pointerleave', onPointerEnd)
  el.addEventListener('contextmenu', onContextMenu)

  return () => {
    clearTimer()
    releaseGuard()
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerEnd)
    el.removeEventListener('pointercancel', onPointerEnd)
    el.removeEventListener('pointerleave', onPointerEnd)
    el.removeEventListener('contextmenu', onContextMenu)
  }
}

export const longpressDirective: Directive<HTMLElement, LongPressBinding> = {
  mounted(el: HTMLElement, binding: DirectiveBinding<LongPressBinding>) {
    // 用可变状态承接最新绑定值：handler 每次渲染可能是新闭包，触发时必须用最新的
    const state: LongPressState = {
      value: binding.value,
      arg: binding.arg,
      detach: () => undefined,
    }
    state.detach = bind(el, () => state.value, binding.arg)
    states.set(el, state)
  },
  updated(el: HTMLElement, binding: DirectiveBinding<LongPressBinding>) {
    const state = states.get(el)
    if (!state) return
    state.value = binding.value
    if (state.arg === binding.arg) return
    // arg 变化才会改变按住时长，此时重挂监听；仅 handler 变化直接读最新值即可
    state.arg = binding.arg
    state.detach()
    state.detach = bind(el, () => state.value, binding.arg)
  },
  unmounted(el: HTMLElement) {
    states.get(el)?.detach()
    states.delete(el)
  },
}
