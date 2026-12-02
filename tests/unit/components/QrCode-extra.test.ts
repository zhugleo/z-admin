/**
 * QrCode 补充分支：logo 合成成功 / 合成失败回退原图 / 图片加载失败 /
 * 参数变化触发重新生成 / 卸载后导出。
 *
 * jsdom 无 canvas 与图片解码：这里用桩替换 Image 与 canvas 2d 上下文，
 * 让 composeLogo 的 try 与 catch 两条路径都能真实执行。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import QRCode from 'qrcode'
import QrCode from '@/components/QrCode'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,raw'),
  },
}))

const mockedToDataURL = vi.mocked(QRCode.toDataURL)
const COMPOSED = 'data:image/png;base64,composed'
const FAILING_LOGO = '/bad-logo.png'

/** 图片桩：src 赋值后异步触发 load；指向 FAILING_LOGO 时触发 error */
class FakeImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  crossOrigin = ''
  private source = ''

  set src(value: string) {
    this.source = value
    setTimeout(() => {
      if (value === FAILING_LOGO) this.onerror?.()
      else this.onload?.()
    }, 0)
  }

  get src(): string {
    return this.source
  }
}

function makeCtx(): Record<string, unknown> {
  return {
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    drawImage: vi.fn(),
    fill: vi.fn(),
    clip: vi.fn(),
    fillStyle: '',
  }
}

interface QrCodeExposed {
  toDataURL: () => Promise<string>
  download: (filename?: string) => void
}

beforeEach(() => {
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    makeCtx() as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(COMPOSED)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('QrCode / logo 合成', () => {
  it('logo 加载成功：合成图写入展示，render 事件先原始图后合成图', async () => {
    mockedToDataURL.mockClear()
    const { wrapper } = await mountWithPlugins(QrCode, {
      props: { value: 'x', logo: '/logo.png', size: 200, logoSize: 0.3 },
    })
    await flushPromises()
    await vi.waitFor(() => expect(wrapper.emitted('render')).toHaveLength(2))

    const renders = wrapper.emitted('render') as string[][]
    expect(renders).toHaveLength(2)
    expect(renders[0]).toEqual(['data:image/png;base64,raw'])
    expect(renders[1]).toEqual([COMPOSED])

    const url = await (wrapper.vm as unknown as QrCodeExposed).toDataURL()
    expect(url).toBe(COMPOSED)
  })

  it('logo 加载失败：合成异常被捕获，回退原始图且不抛错', async () => {
    const { wrapper } = await mountWithPlugins(QrCode, {
      props: { value: 'x', logo: FAILING_LOGO },
    })
    await vi.waitFor(() => expect(wrapper.emitted('render')).toHaveLength(2))

    const renders = wrapper.emitted('render') as string[][]
    expect(renders).toHaveLength(2)
    expect(renders[1]).toEqual(['data:image/png;base64,raw'])
    await expect((wrapper.vm as unknown as QrCodeExposed).toDataURL()).resolves.toBe(
      'data:image/png;base64,raw',
    )
  })

  it('canvas 取不到 2d 上下文：直接返回原始图，不再加载 logo', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { wrapper } = await mountWithPlugins(QrCode, {
      props: { value: 'x', logo: '/logo.png' },
    })
    await flushPromises()
    const renders = wrapper.emitted('render') as string[][]
    expect(renders).toHaveLength(2)
    expect(renders[1]).toEqual(['data:image/png;base64,raw'])
  })

  it('logoSize > 1 视为像素值', async () => {
    const { wrapper } = await mountWithPlugins(QrCode, {
      props: { value: 'x', logo: '/logo.png', logoSize: 48 },
    })
    await flushPromises()
    const logo = wrapper.find('.qrcode__logo')
    expect(logo.attributes('style')).toContain('width: 48px')
  })
})

describe('QrCode / 响应式与导出', () => {
  it('value 变化触发重新生成', async () => {
    mockedToDataURL.mockClear()
    const { wrapper } = await mountWithPlugins(QrCode, { props: { value: 'old' } })
    await flushPromises()
    expect(mockedToDataURL).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ value: 'new' })
    await flushPromises()
    expect(mockedToDataURL).toHaveBeenCalledTimes(2)
    expect(mockedToDataURL).toHaveBeenLastCalledWith('new', expect.anything())
  })

  it('download 未传文件名时使用默认 qrcode-*.png', async () => {
    const { wrapper } = await mountWithPlugins(QrCode, { props: { value: 'x' } })
    await flushPromises()
    let downloaded = ''
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download
    })

    ;(wrapper.vm as unknown as QrCodeExposed).download()
    expect(clickSpy).toHaveBeenCalled()
    expect(downloaded).toMatch(/^qrcode-\d+\.png$/)
  })
})
