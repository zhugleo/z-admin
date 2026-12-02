import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, throttle } from '@/utils/fn'

describe('debounce 防抖', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('连续触发只在停止后执行一次，参数取最后一次', () => {
    const fn = vi.fn<(value: string) => void>()
    const run = debounce(fn, 300)

    run('a')
    run('b')
    run('c')
    vi.advanceTimersByTime(299)
    expect(fn).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('c')
  })

  it('immediate 模式：首次立即执行，窗口内后续触发丢弃', () => {
    const fn = vi.fn<(value: string) => void>()
    const run = debounce(fn, 300, { immediate: true })

    run('first')
    expect(fn).toHaveBeenCalledWith('first')

    run('second')
    run('third')
    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(1)

    // 窗口结束后再次触发 → 又能立即执行
    run('again')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('again')
  })

  it('cancel 丢弃挂起调用', () => {
    const fn = vi.fn<(value: string) => void>()
    const run = debounce(fn, 200)

    run('x')
    run.cancel()
    vi.advanceTimersByTime(500)
    expect(fn).not.toHaveBeenCalled()
  })

  it('flush 立即执行挂起调用；无挂起时不动', () => {
    const fn = vi.fn<(value: string) => void>()
    const run = debounce(fn, 200)

    run.flush()
    expect(fn).not.toHaveBeenCalled()

    run('now')
    run.flush()
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('now')

    // 已 flush 过，计时器不该再补一次
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('throttle 节流', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('窗口起点立即执行，窗口末尾补最后一次', () => {
    const fn = vi.fn<(value: number) => void>()
    const run = throttle(fn, 300)

    run(1)
    expect(fn).toHaveBeenCalledTimes(1)

    run(2)
    run(3)
    expect(fn).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(3)
  })

  it('leading: false → 首次延后到窗口末尾执行', () => {
    const fn = vi.fn<(value: number) => void>()
    const run = throttle(fn, 300, { leading: false })

    run(1)
    expect(fn).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(1)
  })

  it('trailing: false → 窗口内的后续触发直接丢弃', () => {
    const fn = vi.fn<(value: number) => void>()
    const run = throttle(fn, 300, { trailing: false })

    run(1)
    run(2)
    run(3)
    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(1)

    // 窗口过期后的新触发又能立即执行
    vi.advanceTimersByTime(1)
    run(4)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(4)
  })

  it('cancel 清空窗口状态，之后重新按首次处理', () => {
    const fn = vi.fn<(value: number) => void>()
    const run = throttle(fn, 300)

    run(1)
    run(2)
    run.cancel()
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1)

    run(3)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('flush 立即执行挂起调用；无挂起时不动', () => {
    const fn = vi.fn<(value: number) => void>()
    const run = throttle(fn, 300)

    run.flush()
    expect(fn).not.toHaveBeenCalled()

    run(1)
    run(2)
    run.flush()
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(2)
  })
})
