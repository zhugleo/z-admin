/**
 * v-debounce / v-throttle / v-copy / v-longpress 行为测试
 *
 * 用 withDirectives 组装最薄的宿主元素，直接对原生元素派发事件，
 * 避开组件库包装层，断言「真实事件 → 指令行为」这条链路。
 */
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import type { Directive, VNode } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Message } from 'view-ui-plus'
import { debounceDirective } from '@/directives/debounce'
import { throttleDirective } from '@/directives/throttle'
import { copyDirective } from '@/directives/copy'
import { longpressDirective } from '@/directives/longpress'

interface HostOptions {
  /** 指令参数（v-debounce:800 里的 800） */
  arg?: string
  /** 元素文本，用于「不传值复制自身文本」用例 */
  text?: string
  /** 元素自身的点击监听，用于验证长按后点击被吞 */
  onClick?: () => void
}

/** 组件定义的唯一调用点（避免 vue/one-component-per-file 报警） */
function createHost(render: () => VNode) {
  return defineComponent({ name: 'DirectiveHost', setup: () => render })
}

/** 挂载只带一个指令的按钮宿主 */
function mountHost(
  directive: Directive<HTMLElement, never>,
  value: unknown,
  options: HostOptions = {},
) {
  const { arg, text = 'target', onClick } = options
  const Host = createHost(() =>
    withDirectives(h('button', { 'data-testid': 'target', onClick }, text), [
      [directive, value, arg],
    ]),
  )
  // attachTo：长按的点击守卫挂在 document 捕获阶段，元素必须在文档里才能验证拦截
  const wrapper = mount(Host, { attachTo: document.body })
  const button = wrapper.get('[data-testid="target"]')
  return { wrapper, button, el: button.element as HTMLElement }
}

/** 派发指针事件（jsdom 无 PointerEvent，用 MouseEvent 带坐标即可满足监听） */
function pointer(el: HTMLElement, type: string, x = 0, y = 0): void {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))
}

/** 派发一次会冒泡的点击（document 捕获守卫依赖冒泡路径） */
function click(el: HTMLElement): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

describe('v-debounce 指令', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('默认 300ms：连点只执行一次，事件对象透传', async () => {
    const handler = vi.fn()
    const { button } = mountHost(debounceDirective, handler)

    await button.trigger('click')
    await button.trigger('click')
    expect(handler).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.calls[0][0]).toBeInstanceOf(Event)
  })

  it('arg 覆盖默认等待时长', async () => {
    const handler = vi.fn()
    const { button } = mountHost(debounceDirective, handler, { arg: '800' })

    await button.trigger('click')
    vi.advanceTimersByTime(500)
    expect(handler).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('对象形态可换监听事件名', async () => {
    const handler = vi.fn()
    const { button } = mountHost(debounceDirective, { handler, event: 'input', wait: 100 })

    await button.trigger('click')
    vi.advanceTimersByTime(200)
    expect(handler).not.toHaveBeenCalled()

    await button.trigger('input')
    vi.advanceTimersByTime(100)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('immediate: true 首次立即执行', async () => {
    const handler = vi.fn()
    const { button } = mountHost(debounceDirective, { handler, immediate: true })

    await button.trigger('click')
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('组件重渲染不打断挂起的调用', async () => {
    const handler = vi.fn()
    const tick = ref(0)
    const Host = createHost(() =>
      withDirectives(h('button', { 'data-testid': 'target' }, `tick ${tick.value}`), [
        [debounceDirective, handler],
      ]),
    )
    const wrapper = mount(Host)
    click(wrapper.get('[data-testid="target"]').element as HTMLElement)

    tick.value += 1
    await nextTick()

    vi.advanceTimersByTime(300)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('卸载时丢弃挂起调用', async () => {
    const handler = vi.fn()
    const { button, wrapper } = mountHost(debounceDirective, handler)

    await button.trigger('click')
    wrapper.unmount()

    vi.advanceTimersByTime(500)
    expect(handler).not.toHaveBeenCalled()
  })

  it('非法绑定值：不接管事件也不报错', async () => {
    const { button } = mountHost(debounceDirective, undefined)
    await expect(button.trigger('click')).resolves.toBeUndefined()
  })
})

describe('v-throttle 指令', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('窗口内只执行一次，末尾补最后一次', async () => {
    const handler = vi.fn()
    const { button } = mountHost(throttleDirective, handler, { arg: '500' })

    await button.trigger('click')
    expect(handler).toHaveBeenCalledTimes(1)

    await button.trigger('click')
    await button.trigger('click')
    expect(handler).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(500)
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('trailing: false 时不补执行', async () => {
    const handler = vi.fn()
    const { button } = mountHost(throttleDirective, { handler, trailing: false })

    await button.trigger('click')
    await button.trigger('click')
    vi.advanceTimersByTime(400)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('卸载后不再补执行', async () => {
    const handler = vi.fn()
    const { button, wrapper } = mountHost(throttleDirective, handler)

    await button.trigger('click')
    await button.trigger('click')
    wrapper.unmount()

    vi.advanceTimersByTime(500)
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

describe('v-copy 指令', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve())

  beforeEach(() => {
    writeText.mockClear()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    vi.restoreAllMocks()
  })

  it('字符串值：点击复制并走默认提示', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { button } = mountHost(copyDirective, 'z-admin')

    await button.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('z-admin')
    expect(success).toHaveBeenCalledWith('复制成功')
  })

  it('对象值：自定义提示文案，text 优先于元素文本', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { button } = mountHost(
      copyDirective,
      { text: 'Z-2026-0001', successText: '单号已复制' },
      { text: '元素文本' },
    )

    await button.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('Z-2026-0001')
    expect(success).toHaveBeenCalledWith('单号已复制')
  })

  it('不传值：复制元素自身文本', async () => {
    vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { button } = mountHost(copyDirective, undefined, { text: '  pnpm add z-admin  ' })

    await button.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('pnpm add z-admin')
  })

  it('success 回调接管提示，不再弹默认 Message', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const onCopied = vi.fn()
    const { button } = mountHost(copyDirective, { text: '静默', success: onCopied })

    await button.trigger('click')
    await flushPromises()

    expect(onCopied).toHaveBeenCalledWith('静默')
    expect(success).not.toHaveBeenCalled()
  })

  it('复制失败走 error 回调', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'))
    const onError = vi.fn()
    const { button } = mountHost(copyDirective, { text: '会失败', error: onError })

    await button.trigger('click')
    await flushPromises()

    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('卸载后点击不再复制', async () => {
    vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { button, wrapper } = mountHost(copyDirective, 'z-admin')

    wrapper.unmount()
    click(button.element as HTMLElement)
    await flushPromises()

    expect(writeText).not.toHaveBeenCalled()
  })
})

describe('v-longpress 指令', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('按住 800ms 触发', () => {
    const handler = vi.fn()
    const { el } = mountHost(longpressDirective, handler)

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(799)
    expect(handler).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('中途松手不触发', () => {
    const handler = vi.fn()
    const { el } = mountHost(longpressDirective, handler)

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(400)
    pointer(el, 'pointerup')
    vi.advanceTimersByTime(1000)

    expect(handler).not.toHaveBeenCalled()
  })

  it('拖动超过容差不触发', () => {
    const handler = vi.fn()
    const { el } = mountHost(longpressDirective, handler)

    pointer(el, 'pointerdown', 10, 10)
    pointer(el, 'pointermove', 40, 40)
    vi.advanceTimersByTime(1000)

    expect(handler).not.toHaveBeenCalled()
  })

  it('容差内移动仍触发', () => {
    const handler = vi.fn()
    const { el } = mountHost(longpressDirective, { handler, tolerance: 60 })

    pointer(el, 'pointerdown', 10, 10)
    pointer(el, 'pointermove', 40, 40)
    vi.advanceTimersByTime(800)

    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('arg 覆盖按住时长', () => {
    const handler = vi.fn()
    const { el } = mountHost(longpressDirective, handler, { arg: '1500' })

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(1000)
    expect(handler).not.toHaveBeenCalled()

    vi.advanceTimersByTime(500)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('长按触发后吞掉紧随的点击', () => {
    const handler = vi.fn()
    const onClick = vi.fn()
    const { el } = mountHost(longpressDirective, handler, { onClick })

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(handler).toHaveBeenCalledTimes(1)

    click(el)
    expect(onClick).not.toHaveBeenCalled()

    // 守卫一次性：下一次点击恢复正常
    click(el)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('非法绑定值：按住不触发也不报错', () => {
    const { el } = mountHost(longpressDirective, undefined)

    pointer(el, 'pointerdown')
    expect(() => vi.advanceTimersByTime(1000)).not.toThrow()
  })

  it('卸载后清掉计时器', () => {
    const handler = vi.fn()
    const { el, wrapper } = mountHost(longpressDirective, handler)

    pointer(el, 'pointerdown')
    wrapper.unmount()
    vi.advanceTimersByTime(1000)

    expect(handler).not.toHaveBeenCalled()
  })
})
