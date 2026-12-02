/**
 * 函数工具：防抖（debounce）与节流（throttle）
 *
 * 纯函数模块，不碰 DOM、不依赖任何 UI 库，指令层与业务代码共用。
 *
 * - 防抖：连续触发只在「停下来之后」执行一次；immediate 打开则先执行一次再进入等待窗口。
 * - 节流：固定时间窗口内最多执行一次；leading 控制窗口起点、trailing 控制窗口末尾补一次。
 * - 两者返回的包装函数都带 cancel() / flush()，供组件卸载、指令解绑时收尾。
 */

/** 防抖 / 节流的包装函数：原函数签名 + 两个收尾方法 */
export interface CancelableFn<A extends unknown[]> {
  (...args: A): void
  /** 丢弃尚未执行的挂起调用 */
  cancel(): void
  /** 立即执行挂起的那次调用（没有挂起则什么都不做） */
  flush(): void
}

/** 防抖配置 */
export interface DebounceOptions {
  /** 首次触发立即执行，之后进入等待窗口（默认 false） */
  immediate?: boolean
}

/** 节流配置 */
export interface ThrottleOptions {
  /** 窗口起点是否执行，默认 true */
  leading?: boolean
  /** 窗口末尾是否补执行最后一次，默认 true */
  trailing?: boolean
}

/**
 * 防抖
 *
 * @param fn 目标函数
 * @param wait 等待毫秒数，默认 300
 * @param options immediate：首次立即执行
 */
export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  wait = 300,
  options: DebounceOptions = {},
): CancelableFn<A> {
  const { immediate = false } = options
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending: A | null = null

  function stopTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function invoke(args: A): void {
    pending = null
    fn(...args)
  }

  const wrapped = ((...args: A) => {
    const callNow = immediate && timer === null
    pending = args
    stopTimer()
    timer = setTimeout(() => {
      timer = null
      // immediate 模式首次已在下面同步执行过，这里不再重复
      if (!immediate && pending) invoke(pending)
      pending = null
    }, wait)
    if (callNow) invoke(args)
  }) as CancelableFn<A>

  wrapped.cancel = () => {
    stopTimer()
    pending = null
  }

  wrapped.flush = () => {
    if (timer === null || !pending) return
    const args = pending
    stopTimer()
    invoke(args)
  }

  return wrapped
}

/**
 * 节流
 *
 * @param fn 目标函数
 * @param wait 窗口毫秒数，默认 300
 * @param options leading / trailing 控制窗口两端是否执行
 */
export function throttle<A extends unknown[]>(
  fn: (...args: A) => void,
  wait = 300,
  options: ThrottleOptions = {},
): CancelableFn<A> {
  const { leading = true, trailing = true } = options
  /** 上次实际执行时间，0 表示尚未执行过 */
  let last = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending: A | null = null

  function stopTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function invoke(args: A): void {
    last = Date.now()
    pending = null
    fn(...args)
  }

  const wrapped = ((...args: A) => {
    const now = Date.now()
    // 首次调用：leading 打开则把基准点前移一个窗口，使其立即到期
    if (last === 0) last = leading ? now - wait : now
    const remaining = wait - (now - last)

    if (remaining <= 0) {
      stopTimer()
      invoke(args)
      return
    }

    pending = args
    if (trailing && timer === null) {
      timer = setTimeout(() => {
        timer = null
        if (pending) invoke(pending)
      }, remaining)
    }
  }) as CancelableFn<A>

  wrapped.cancel = () => {
    stopTimer()
    last = 0
    pending = null
  }

  wrapped.flush = () => {
    if (!pending) return
    stopTimer()
    invoke(pending)
  }

  return wrapped
}
