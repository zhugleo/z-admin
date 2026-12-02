/**
 * 指令示例页测试：真实注册 v-debounce / v-throttle / v-copy / v-longpress，
 * 覆盖输入与点击防抖、节流补执行、静默/自定义/元素自身文本复制、
 * 长按触发与点击吞掉、以及事件日志最多保留 8 条。
 */
import { flushPromises } from '@vue/test-utils'
import type { Directive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Message } from 'view-ui-plus'
import { debounceDirective } from '@/directives/debounce'
import { throttleDirective } from '@/directives/throttle'
import { copyDirective } from '@/directives/copy'
import { longpressDirective } from '@/directives/longpress'
import DirectivesDemo from '@/views/demo/directives-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

type Wrapper = Awaited<ReturnType<typeof mountWithPlugins>>['wrapper']

const directives = {
  debounce: debounceDirective,
  throttle: throttleDirective,
  copy: copyDirective,
  longpress: longpressDirective,
} as unknown as Record<string, Directive>

function mountDemo() {
  return mountWithPlugins(DirectivesDemo, { directives })
}

function buttonByText(wrapper: Wrapper, text: string) {
  return wrapper.findAll('button').find(button => button.text() === text)!
}

/** 派发指针事件（jsdom 无 PointerEvent，用带坐标的 MouseEvent 即可） */
function pointer(el: Element, type: string, x = 0, y = 0): void {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))
}

function click(el: Element): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve())

beforeEach(() => {
  vi.useFakeTimers()
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('demo · 指令示例页 · v-debounce', () => {
  it('输入防抖：值稳定后再触发，停止输入 500ms 才计数一次请求', async () => {
    const { wrapper } = await mountDemo()
    const input = wrapper.find('input[placeholder="试着快速输入几个字"]')

    // 首次变更会触发组件重渲染（内联绑定对象换新引用 → 指令重建监听），
    // 因此等重渲染完成后再用同一输入值触发，验证防抖窗口本身
    await input.setValue('z-admin')
    vi.advanceTimersByTime(600)
    await Promise.resolve()
    expect(wrapper.text()).toContain('输入值：z-admin')
    expect(wrapper.text()).toContain('请求次数：0')

    await input.trigger('input')
    expect(wrapper.text()).toContain('请求次数：0')

    vi.advanceTimersByTime(499)
    await Promise.resolve()
    expect(wrapper.text()).toContain('请求次数：0')

    vi.advanceTimersByTime(1)
    await Promise.resolve()
    expect(wrapper.text()).toContain('请求次数：1')
    expect(wrapper.text()).toContain('最后一次请求：z-admin')
    expect(wrapper.text()).toContain('防抖搜索：z-admin')
  })

  it('输入防抖：空内容记录为「（空）」', async () => {
    const { wrapper } = await mountDemo()
    const input = wrapper.find('input[placeholder="试着快速输入几个字"]')

    await input.trigger('input')
    vi.advanceTimersByTime(500)
    await Promise.resolve()

    expect(wrapper.text()).toContain('请求次数：1')
    expect(wrapper.text()).toContain('最后一次请求：（空）')
    expect(wrapper.text()).toContain('防抖搜索：（空）')
  })

  it('点击防抖：连点 3 次只提交 1 次，事件日志写入记录', async () => {
    const { wrapper } = await mountDemo()
    const save = buttonByText(wrapper, '连续点击保存')

    await save.trigger('click')
    await save.trigger('click')
    await save.trigger('click')
    expect(wrapper.text()).toContain('点击 3 次')
    expect(wrapper.text()).toContain('实际执行 0 次')

    vi.advanceTimersByTime(299)
    await Promise.resolve()
    expect(wrapper.text()).toContain('实际执行 0 次')

    vi.advanceTimersByTime(1)
    await Promise.resolve()
    expect(wrapper.text()).toContain('实际执行 1 次')
    expect(wrapper.text()).toContain('防抖保存已提交（第 1 次）')
  })
})

describe('demo · 指令示例页 · v-throttle', () => {
  it('1 秒窗口内只执行一次，窗口结束时补最后一次', async () => {
    const { wrapper } = await mountDemo()
    const submit = buttonByText(wrapper, '疯狂点击提交')

    await submit.trigger('click')
    await submit.trigger('click')
    await submit.trigger('click')
    expect(wrapper.text()).toContain('点击 3 次')
    expect(wrapper.text()).toContain('实际执行 1 次')

    vi.advanceTimersByTime(1000)
    await Promise.resolve()
    expect(wrapper.text()).toContain('实际执行 2 次')
    expect(wrapper.text()).toContain('节流提交已执行（第 2 次）')
  })
})

describe('demo · 指令示例页 · v-copy', () => {
  it('默认复制：复制输入框内容并弹默认提示', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    await buttonByText(wrapper, '复制').trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('z-admin：一行模板就能复制，不用再写 clipboard 样板代码')
    expect(success).toHaveBeenCalledWith('复制成功')
  })

  it('修改复制源输入框后按最新内容复制', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    await wrapper.find('.max-w-md input').setValue('新的复制内容')
    await buttonByText(wrapper, '复制').trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('新的复制内容')
    expect(success).toHaveBeenCalledWith('复制成功')
  })

  it('静默复制：走 success 回调，不弹提示，计数 +1', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    await buttonByText(wrapper, '静默复制').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('静默成功 1 次')
    expect(success).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('静默复制成功（未弹提示）')
  })

  it('列表行复制：使用自定义 successText', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    await wrapper
      .findAll('button')
      .filter(button => button.text() === '复制单号')[0]
      .trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('Z-2026-0001')
    expect(success).toHaveBeenCalledWith('已复制单号 Z-2026-0001')
  })

  it('不传值：复制元素自身文本（去除首尾空白）', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    const command = wrapper.findAll('span').find(node => node.text().includes('pnpm add z-admin'))!
    await command.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('pnpm add z-admin')
    expect(success).toHaveBeenCalledWith('复制成功')
  })

  it('按钮不传值：复制按钮自身文本', async () => {
    vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountDemo()

    await buttonByText(wrapper, '复制这行命令').trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('复制这行命令')
  })
})

describe('demo · 指令示例页 · v-longpress', () => {
  it('按住 800ms 触发删除，并吞掉紧随的这一次点击', async () => {
    const { wrapper } = await mountDemo()
    // 长按的点击守卫挂在 document 捕获阶段，元素必须在文档中才能验证拦截
    document.body.appendChild(wrapper.element)
    const target = buttonByText(wrapper, '按住 800ms 删除').element as HTMLElement

    pointer(target, 'pointerdown')
    vi.advanceTimersByTime(799)
    await Promise.resolve()
    expect(wrapper.text()).toContain('长按触发 0 次')

    vi.advanceTimersByTime(1)
    await Promise.resolve()
    expect(wrapper.text()).toContain('长按触发 1 次')
    expect(wrapper.text()).toContain('长按触发删除（第 1 次）')

    click(target)
    await Promise.resolve()
    expect(wrapper.text()).toContain('普通点击 0 次')

    click(target)
    await Promise.resolve()
    expect(wrapper.text()).toContain('普通点击 1 次')

    wrapper.element.remove()
  })

  it('自定义 1500ms 长按：时长覆盖默认值', async () => {
    const { wrapper } = await mountDemo()
    document.body.appendChild(wrapper.element)
    const target = buttonByText(wrapper, '按住 1.5s').element as HTMLElement

    pointer(target, 'pointerdown')
    vi.advanceTimersByTime(1000)
    await Promise.resolve()
    expect(wrapper.text()).toContain('长按触发 0 次')

    vi.advanceTimersByTime(500)
    await Promise.resolve()
    expect(wrapper.text()).toContain('长按触发 1 次')

    wrapper.element.remove()
  })
})

describe('demo · 指令示例页 · 事件日志', () => {
  it('日志最多保留最近 8 条', async () => {
    const { wrapper } = await mountDemo()
    const save = buttonByText(wrapper, '连续点击保存')

    for (let index = 0; index < 9; index += 1) {
      await save.trigger('click')
      vi.advanceTimersByTime(300)
      await Promise.resolve()
    }

    const records = wrapper.findAll('span').filter(node => node.text().includes('防抖保存已提交'))
    expect(records).toHaveLength(8)
    // 最新一条在最上面
    expect(records[0].text()).toContain('（第 9 次）')
  })
})
