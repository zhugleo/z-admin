/**
 * ReIcon / SVG 解析补充分支：空输入、无 svg 标签、空内容、缺 viewBox 时按
 * width/height 推导；以及 re-icon 的 src 拉取、远程 iconify 回落、未知图标告警、
 * 字符串尺寸与颜色、ivu 图标切换时的告警探测。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parseSvgContent, sanitizeSvgBody } from '@/components/ReIcon/src/svg'
import ReIcon from '@/components/ReIcon'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('svg 解析与清洗', () => {
  it('空输入 / 非 SVG 文本 / 空内容：返回 null', () => {
    expect(parseSvgContent()).toBeNull()
    expect(parseSvgContent('')).toBeNull()
    expect(parseSvgContent('<div>not svg</div>')).toBeNull()
    expect(parseSvgContent('<svg viewBox="0 0 24 24">   </svg>')).toBeNull()
  })

  it('缺少 viewBox：按 width/height 推导视口', () => {
    expect(parseSvgContent('<svg width="16" height="32"><path d="M0 0"/></svg>')?.viewBox).toBe(
      '0 0 16 32',
    )
  })

  it('既无 viewBox 也无宽高：回退 24 视口', () => {
    expect(parseSvgContent('<svg><path d="M0 0"/></svg>')?.viewBox).toBe('0 0 24 24')
  })

  it('清洗：移除注释、foreignObject、单双引号事件属性与 javascript: 协议', () => {
    const body = sanitizeSvgBody(
      '<!-- c --><foreignObject><p>x</p></foreignObject><g onclick="alert(1)" onmouseover=\'bad()\' fill="javascript:alert(2)"/>',
    )
    expect(body).not.toContain('foreignObject')
    expect(body).not.toContain('onclick')
    expect(body).not.toContain('onmouseover')
    expect(body).not.toContain('javascript:')
    expect(body).toContain('<g')
  })
})

describe('ReIcon / src 与远程图标', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('src 拉取成功：解析并渲染远程 SVG', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve('<svg viewBox="0 0 8 8"><rect width="8" height="8"/></svg>'),
      }),
    )
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { src: '/icons/a.svg' } })
    await flushPromises()

    const svg = wrapper.get('svg.re-icon')
    expect(svg.attributes('viewBox')).toBe('0 0 8 8')
    expect(svg.html()).toContain('rect')
  })

  it('src 响应非 2xx：不渲染 SVG', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, text: () => Promise.resolve('') }),
    )
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { src: '/icons/404.svg' } })
    await flushPromises()
    expect(wrapper.find('svg.re-icon').exists()).toBe(false)
  })

  it('src 请求异常：静默降级，不抛错', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net down')))
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { src: '/icons/err.svg' } })
    await flushPromises()
    expect(wrapper.find('svg.re-icon').exists()).toBe(false)
  })

  it('开启远程图标：本地注册表未命中时从 iconify 拉取', async () => {
    vi.stubEnv('VITE_ICON_REMOTE', 'true')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5"/></svg>'),
    })
    vi.stubGlobal('fetch', fetchMock)

    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'iconify/remoteonly:dot' },
    })
    await vi.waitFor(() => expect(wrapper.find('svg.re-icon').exists()).toBe(true))
    expect(fetchMock).toHaveBeenCalledWith('https://api.iconify.design/remoteonly/dot.svg')
    expect(wrapper.get('svg.re-icon').html()).toContain('circle')
  })
})

describe('ReIcon / 尺寸、颜色与告警', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('size 传字符串时按原值输出，fallback 字号回退 12px', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'ep/missing', size: '1.5em', color: 'rgb(1, 2, 3)', fallback: 'text' },
    })
    const fallback = wrapper.get('.re-icon--fallback')
    expect(fallback.attributes('style')).toContain('width: 1.5em')
    expect(fallback.attributes('style')).toContain('height: 1.5em')
    expect(fallback.attributes('style')).toContain('font-size: 12px')
    expect(fallback.attributes('style')).toContain('color: rgb(1, 2, 3)')
    // 无 fallbackText 时用点号占位
    expect(fallback.text()).toBe('·')
  })

  it('fallbackText 全空格：仍用点号占位', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = await mountWithPlugins(ReIcon, {
      props: { icon: 'ep/missing', fallback: 'text', fallbackText: '   ' },
    })
    expect(wrapper.get('.re-icon--fallback').text()).toBe('·')
  })

  it('无法识别的图标：挂载时输出一次中文告警', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await mountWithPlugins(ReIcon, { props: { icon: 'ep/unknown-icon' } })
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[ReIcon] 无法识别图标 "ep/unknown-icon"'),
    )
  })

  it('ivu 图标名变化：重新执行字形探测（测试环境不告警）', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = await mountWithPlugins(ReIcon, { props: { icon: 'ivu/ios-home' } })
    await wrapper.setProps({ icon: 'ivu/ios-person' })
    await flushPromises()
    expect(wrapper.find('.ivu-icon-ios-person').exists()).toBe(true)
    expect(warnSpy).not.toHaveBeenCalled()
  })
})
