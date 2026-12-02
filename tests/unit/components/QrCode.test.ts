/**
 * QrCode 组件测试：默认渲染 / value 传参 / size 样式 / logo 叠加 /
 * disabled 遮罩与文案 / click 事件 / 暴露的 toDataURL 与 download。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import QRCode from 'qrcode'
import QrCode from '@/components/QrCode'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,xxx'),
  },
}))

const mockedToDataURL = vi.mocked(QRCode.toDataURL)

// jsdom 未实现 canvas，静默 getContext（返回 null）以消除 not-implemented 噪音；
// 组件对 ctx 为空已做降级，logo 合成退化为原始图。
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

interface QrCodeExposed {
  toDataURL: () => Promise<string>
  download: (filename?: string) => void
}

async function mountQrCode(props: Record<string, unknown> = {}) {
  const { wrapper } = await mountWithPlugins(QrCode, { props })
  await flushPromises()
  return wrapper
}

function exposed(wrapper: VueWrapper) {
  return wrapper.vm as unknown as QrCodeExposed
}

describe('QrCode 组件', () => {
  it('默认渲染二维码 img，并触发 render 事件', async () => {
    const wrapper = await mountQrCode({ value: 'https://example.com' })
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('data:image/png;base64,xxx')
    expect(wrapper.emitted('render')).toBeTruthy()
    expect(wrapper.emitted('render')?.[0]).toEqual(['data:image/png;base64,xxx'])
  })

  it('value 透传给 qrcode.toDataURL', async () => {
    await mountQrCode({ value: 'hello-qrcode' })
    expect(mockedToDataURL).toHaveBeenCalledWith(
      'hello-qrcode',
      expect.objectContaining({ errorCorrectionLevel: 'M' }),
    )
  })

  it('size 决定容器与图片尺寸（默认 200，可自定义）', async () => {
    const def = await mountQrCode({ value: 'x' })
    expect(def.find('.qrcode').attributes('style')).toContain('width: 200px')
    expect(def.find('.qrcode').attributes('style')).toContain('height: 200px')

    const big = await mountQrCode({ value: 'x', size: 320 })
    expect(big.find('.qrcode').attributes('style')).toContain('width: 320px')
    expect(big.find('.qrcode').attributes('style')).toContain('height: 320px')
  })

  it('fgColor/bgColor/level/margin 透传给 qrcode.toDataURL', async () => {
    await mountQrCode({
      value: 'x',
      fgColor: '#123456',
      bgColor: '#ffffff',
      level: 'H',
      margin: 4,
    })
    expect(mockedToDataURL).toHaveBeenCalledWith(
      'x',
      expect.objectContaining({
        errorCorrectionLevel: 'H',
        margin: 4,
        color: { dark: '#123456', light: '#ffffff' },
      }),
    )
  })

  it('传入 logo 时叠加 logo 图片并按比例计算尺寸', async () => {
    const wrapper = await mountQrCode({ value: 'x', logo: '/logo.png', logoSize: 0.2 })
    const logo = wrapper.find('.qrcode__logo')
    expect(logo.exists()).toBe(true)
    expect(logo.attributes('src')).toBe('/logo.png')
    // 默认 size 200，logoSize 0.2 → 40px
    expect(logo.attributes('style')).toContain('width: 40px')
    expect(logo.attributes('style')).toContain('height: 40px')
  })

  it('disabled 显示遮罩与文案，且不触发 click', async () => {
    const wrapper = await mountQrCode({
      value: 'x',
      disabled: true,
      disabledText: '二维码已过期',
    })
    const mask = wrapper.find('.qrcode__mask')
    expect(mask.exists()).toBe(true)
    expect(mask.text()).toContain('二维码已过期')

    await wrapper.find('.qrcode').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('非 disabled 点击触发 click 并携带原生事件', async () => {
    const wrapper = await mountQrCode({ value: 'x' })
    await wrapper.find('.qrcode').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect((wrapper.emitted('click')?.[0] as MouseEvent[])[0]).toBeInstanceOf(MouseEvent)
  })

  it('暴露 toDataURL 返回当前二维码 dataURL', async () => {
    const wrapper = await mountQrCode({ value: 'x' })
    const url = await exposed(wrapper).toDataURL()
    expect(url).toBe('data:image/png;base64,xxx')
  })

  it('暴露 download 触发浏览器下载（默认文件名 qrcode-*.png）', async () => {
    const wrapper = await mountQrCode({ value: 'x' })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const appendSpy = vi.spyOn(document.body, 'appendChild')
    const removeSpy = vi.spyOn(document.body, 'removeChild')

    exposed(wrapper).download('custom.png')

    expect(clickSpy).toHaveBeenCalled()
    expect(appendSpy).toHaveBeenCalled()
    expect(removeSpy).toHaveBeenCalled()

    clickSpy.mockRestore()
    appendSpy.mockRestore()
    removeSpy.mockRestore()
  })
})
