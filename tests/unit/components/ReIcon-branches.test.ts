/**
 * ReIcon 补充分支：字符串尺寸、占位字形两种来源、src 远程加载的成功/失败/竞态、
 * 以及开启远程 iconify 后的异步补图。
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReIcon from '@/components/ReIcon'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const SVG = '<svg viewBox="0 0 16 16"><path d="M0 0h16v16H0z" /></svg>'

function stubFetch(impl: (url: string) => Promise<Partial<Response>>): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => impl(url)),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('ReIcon / 补充分支', () => {
  it('字符串尺寸原样用于样式，占位字号回退 12px', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: '无法识别的图标', fallback: 'dot', size: '2em' },
    })

    const fallback = wrapper.get('.re-icon--fallback')
    expect(fallback.attributes('style')).toContain('width: 2em')
    expect(fallback.attributes('style')).toContain('font-size: 12px')
    expect(fallback.text()).toBe('·')
  })

  it('fallbackText 为空时占位符用中点，有文案时取首字母大写', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: '无法识别', fallback: 'text', fallbackText: '  ' },
    })
    expect(wrapper.get('.re-icon--fallback').text()).toBe('·')

    const { wrapper: withText } = await mountWithPlugins(ReIcon, {
      props: { icon: '无法识别', fallback: 'text', fallbackText: 'menu' },
    })
    expect(withText.get('.re-icon--fallback').text()).toBe('M')
  })

  it('未注册的 iconify 图标走占位块', async () => {
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'iconify/lucide/not-registered', fallback: 'dot' },
    })
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.find('.re-icon--fallback').exists()).toBe(true)
  })

  it('src 拉取成功渲染内联 SVG，失败则回退占位', async () => {
    stubFetch(() => Promise.resolve({ ok: true, text: () => Promise.resolve(SVG) }))
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { src: '/icons/a.svg', fallback: 'dot' },
    })
    await flushPromises()
    expect(wrapper.find('svg').exists()).toBe(true)

    stubFetch(() => Promise.resolve({ ok: false }))
    const { wrapper: failed } = await mountWithPlugins(ReIcon, {
      props: { src: '/icons/b.svg', fallback: 'dot' },
    })
    await flushPromises()
    expect(failed.find('svg').exists()).toBe(false)
    expect(failed.find('.re-icon--fallback').exists()).toBe(true)
  })

  it('src 请求抛错时按空内容处理', async () => {
    stubFetch(() => Promise.reject(new Error('offline')))
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { src: '/icons/c.svg', fallback: 'dot' },
    })
    await flushPromises()
    expect(wrapper.find('.re-icon--fallback').exists()).toBe(true)
  })

  it('src 变化时只有最后一次请求结果生效', async () => {
    const pending: Array<(value: Partial<Response>) => void> = []
    stubFetch(
      () =>
        new Promise<Partial<Response>>(resolve => {
          pending.push(resolve)
        }),
    )

    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { src: '/icons/first.svg', fallback: 'dot' },
    })
    await wrapper.setProps({ src: '/icons/second.svg' })

    // 先返回旧请求，再返回新请求：旧结果必须被丢弃
    pending[0]?.({ ok: true, text: () => Promise.resolve(SVG) })
    await flushPromises()
    expect(wrapper.find('svg').exists()).toBe(false)

    pending[1]?.({ ok: true, text: () => Promise.resolve(SVG) })
    await flushPromises()
    expect(wrapper.find('svg').exists()).toBe(true)
  })

  it('远程图标开关默认关闭，未注册图标直接走占位块', async () => {
    stubFetch(() => Promise.resolve({ ok: true, text: () => Promise.resolve(SVG) }))

    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'iconify/lucide/remote-only', fallback: 'dot' },
    })
    await flushPromises()

    // 默认内网/断网环境不发起远程请求，避免渲染抖动
    expect(vi.mocked(fetch)).not.toHaveBeenCalled()
    expect(wrapper.find('.re-icon--fallback').exists()).toBe(true)
  })
})
