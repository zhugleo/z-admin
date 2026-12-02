/**
 * v-longpress 补充分支：非法 arg 回退默认时长、对象形态 duration、按住期间拦截
 * 系统菜单、未按下时的移动、点击守卫目标在元素外 / 超时自摘、更新时换 handler
 * 与换 arg 重绑监听、pointerleave 取消。
 */
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import type { VNode } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { longpressDirective } from '@/directives/longpress'

interface HostOptions {
  arg?: string
  onClick?: () => void
  text?: string
}

function createHost(render: () => VNode) {
  return defineComponent({ name: 'LongPressHost', setup: () => render })
}

function mountHost(value: unknown, options: HostOptions = {}) {
  const { arg, onClick, text = 'target' } = options
  const Host = createHost(() =>
    withDirectives(h('button', { 'data-testid': 'target', onClick }, text), [
      [longpressDirective, value, arg],
    ]),
  )
  const wrapper = mount(Host, { attachTo: document.body })
  const el = wrapper.get('[data-testid="target"]').element as HTMLElement
  return { wrapper, el }
}

function pointer(el: HTMLElement, type: string, x = 0, y = 0): void {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))
}

function click(target: HTMLElement | Element): void {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('v-longpress / 参数解析', () => {
  it('非法 arg（非数字）回退默认 800ms', () => {
    const handler = vi.fn()
    const { el } = mountHost(handler, { arg: 'abc' })

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(799)
    expect(handler).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('非正数 arg 同样回退默认时长', () => {
    const handler = vi.fn()
    const { el } = mountHost(handler, { arg: '0' })

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('对象形态 duration 生效，arg 优先级更高', () => {
    const byDuration = vi.fn()
    const first = mountHost({ handler: byDuration, duration: 300 })
    pointer(first.el, 'pointerdown')
    vi.advanceTimersByTime(299)
    expect(byDuration).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(byDuration).toHaveBeenCalledTimes(1)

    const byArg = vi.fn()
    const second = mountHost({ handler: byArg, duration: 300 }, { arg: '500' })
    pointer(second.el, 'pointerdown')
    vi.advanceTimersByTime(400)
    expect(byArg).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(byArg).toHaveBeenCalledTimes(1)
  })
})

describe('v-longpress / 取消与守卫', () => {
  it('pointerleave 取消未完成的长按', () => {
    const handler = vi.fn()
    const { el } = mountHost(handler)

    pointer(el, 'pointerdown')
    pointer(el, 'pointerleave')
    vi.advanceTimersByTime(1000)
    expect(handler).not.toHaveBeenCalled()
  })

  it('未按下时移动：不报错也不影响后续长按', () => {
    const handler = vi.fn()
    const { el } = mountHost(handler)

    pointer(el, 'pointermove', 50, 50)
    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('按住期间拦截系统上下文菜单，松手后放行', () => {
    const { el } = mountHost(vi.fn())

    pointer(el, 'pointerdown')
    const whilePressing = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    el.dispatchEvent(whilePressing)
    expect(whilePressing.defaultPrevented).toBe(true)

    pointer(el, 'pointerup')
    const afterRelease = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    el.dispatchEvent(afterRelease)
    expect(afterRelease.defaultPrevented).toBe(false)
  })

  it('长按后点击落在其他元素：守卫自摘，元素自身点击恢复正常', () => {
    const handler = vi.fn()
    const onClick = vi.fn()
    const { el } = mountHost(handler, { onClick })
    const other = document.createElement('div')
    document.body.appendChild(other)

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(handler).toHaveBeenCalledTimes(1)

    click(other)
    click(el)
    expect(onClick).toHaveBeenCalledTimes(1)

    other.remove()
  })

  it('触摸端未产生点击：守卫 1000ms 后自动摘除', () => {
    const handler = vi.fn()
    const onClick = vi.fn()
    const { el } = mountHost(handler, { onClick })

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(handler).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1000)
    click(el)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('v-longpress / 更新重绑', () => {
  it('仅更换 handler：arg 不变时直接使用最新闭包', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const handler = ref(first)
    const Host = createHost(() =>
      withDirectives(h('button', { 'data-testid': 'target' }, 'target'), [
        [longpressDirective, () => handler.value()],
      ]),
    )
    const wrapper = mount(Host, { attachTo: document.body })
    const el = wrapper.get('[data-testid="target"]').element as HTMLElement

    handler.value = second
    await nextTick()
    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(800)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('arg 变化：重挂监听并按新时长触发', async () => {
    const handler = vi.fn()
    const arg = ref<string | undefined>(undefined)
    const Host = createHost(() =>
      withDirectives(h('button', { 'data-testid': 'target' }, 'target'), [
        [longpressDirective, handler, arg.value],
      ]),
    )
    const wrapper = mount(Host, { attachTo: document.body })
    const el = wrapper.get('[data-testid="target"]').element as HTMLElement

    arg.value = '200'
    await nextTick()

    pointer(el, 'pointerdown')
    vi.advanceTimersByTime(199)
    expect(handler).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(handler).toHaveBeenCalledTimes(1)
  })
})
