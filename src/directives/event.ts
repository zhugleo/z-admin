/**
 * 事件类指令公共壳（v-debounce / v-throttle 共用）
 *
 * 职责只有三件事：解析绑定值 → 挂原生监听 → 变化或卸载时解绑。
 * 具体「用防抖还是节流」由调用方传入的 create 决定，两个指令文件各自很薄。
 *
 * 绑定值两种写法：
 *   v-debounce="onSave"                                  → 处理函数，默认 click / 300ms
 *   v-debounce:800="onSave"                              → arg 指定等待毫秒数
 *   v-debounce="{ handler: onSave, event: 'input', ... }" → 完整配置
 * 显式 arg 优先于配置对象里的 wait。
 */
import type { Directive, DirectiveBinding } from 'vue'

/** 事件处理函数：指令只会传一个原生事件对象 */
export type EventHandler = (event: Event) => void

/** 指令运行期使用的包装函数（防抖/节流返回值的可调用子集） */
export interface EventRunner {
  (event: Event): void
  /** 丢弃挂起调用 */
  cancel(): void
}

/** 绑定值对象形态的公共字段 */
export interface EventBindingBase {
  handler: EventHandler
  /** 等待毫秒数，arg 存在时以 arg 为准 */
  wait?: number
  /** 监听的事件名，默认 click */
  event?: string
}

/** 指令绑定值：函数，或「公共字段 + 各自扩展」的对象 */
export type EventBinding<T extends object> = EventHandler | (EventBindingBase & T)

/** 解析结果 */
export interface ParsedEventBinding<T extends object> {
  handler: EventHandler
  wait: number
  event: string
  /** 对象形态下除公共字段外的扩展配置；函数形态为空对象 */
  extra: T
}

/** 把 binding.arg 解析成毫秒数；非法或非正数返回 undefined */
function parseArgWait(arg: string | undefined): number | undefined {
  if (arg === undefined || arg === '') return undefined
  const value = Number(arg)
  return Number.isFinite(value) && value > 0 ? value : undefined
}

/**
 * 解析绑定值；非法写法在开发环境给出告警并返回 null（指令不接管，元素行为保持原样）
 */
export function parseEventBinding<T extends object>(
  value: EventBinding<T> | undefined,
  arg: string | undefined,
  defaultWait: number,
  name: string,
): ParsedEventBinding<T> | null {
  const argWait = parseArgWait(arg)

  if (typeof value === 'function') {
    return {
      handler: value as EventHandler,
      wait: argWait ?? defaultWait,
      event: 'click',
      extra: {} as T,
    }
  }

  if (value && typeof value === 'object' && typeof value.handler === 'function') {
    return {
      handler: value.handler,
      wait: argWait ?? value.wait ?? defaultWait,
      event: value.event || 'click',
      extra: value as unknown as T,
    }
  }

  warnInvalid(name, value)
  return null
}

/** 开发环境提示非法绑定值（测试态静默，避免噪音） */
function warnInvalid(name: string, value: unknown): void {
  if (!import.meta.env.DEV || import.meta.env.MODE === 'test') return
  console.warn(`[v-${name}] 绑定值必须是处理函数或 { handler } 配置对象，当前收到：`, value)
}

/** 指令运行期状态：用于判断是否需要重挂监听 */
interface EventBindingState<T extends object> {
  /** 上次绑定的原始值（引用比较） */
  raw: EventBinding<T> | undefined
  /** 上次的 arg */
  arg: string | undefined
  /** 解绑：移除监听并取消挂起的调用 */
  detach(): void
}

/** 指令工厂配置 */
export interface EventDirectiveConfig<T extends object> {
  /** 指令名，仅用于告警文案 */
  name: string
  /** 未指定 wait 时的默认毫秒数 */
  defaultWait: number
  /** 生成包装函数；extra 为对象形态下的扩展配置 */
  create(handler: EventHandler, wait: number, extra: T): EventRunner
}

/**
 * 创建「绑定事件 + 自动重建」的指令
 *
 * updated 时只在绑定值或 arg 变化后重建监听：组件任意重渲染都会触发 updated，
 * 无脑重建会把正在等待的防抖调用一起取消掉。
 */
export function createEventDirective<T extends object>(
  config: EventDirectiveConfig<T>,
): Directive<HTMLElement, EventBinding<T>> {
  const states = new WeakMap<HTMLElement, EventBindingState<T>>()

  function attach(el: HTMLElement, binding: DirectiveBinding<EventBinding<T>>): void {
    const previous = states.get(el)
    if (previous && previous.raw === binding.value && previous.arg === binding.arg) return
    previous?.detach()

    const parsed = parseEventBinding<T>(binding.value, binding.arg, config.defaultWait, config.name)
    if (!parsed) {
      states.delete(el)
      return
    }

    const run = config.create(parsed.handler, parsed.wait, parsed.extra)
    const listener = (event: Event): void => run(event)
    el.addEventListener(parsed.event, listener)
    states.set(el, {
      raw: binding.value,
      arg: binding.arg,
      detach() {
        el.removeEventListener(parsed.event, listener)
        run.cancel()
      },
    })
  }

  return {
    mounted: attach,
    updated: attach,
    unmounted(el: HTMLElement) {
      states.get(el)?.detach()
      states.delete(el)
    },
  }
}
