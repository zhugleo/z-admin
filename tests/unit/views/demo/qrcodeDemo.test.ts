/**
 * QrCode 演示页测试：四个示例（基础 / 自定义样式 / Logo / 失效）渲染、
 * 点击与下载提示、尺寸 / 颜色 / 纠错级别联动、Logo 与失效开关。
 *
 * 二维码生成依赖 canvas，jsdom 下桩掉 qrcode 库与 canvas.getContext，
 * 组件与演示页逻辑保持真实执行。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InputNumber, Message, Switch } from 'view-ui-plus'
import QRCode from 'qrcode'
import QrCodeDemo from '@/views/demo/qrcode-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,xxx'),
  },
}))

const mockedToDataURL = vi.mocked(QRCode.toDataURL)

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

describe('demo · QrCode 示例页', () => {
  it('四个示例各渲染一个二维码', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    expect(wrapper.findAll('.qrcode')).toHaveLength(4)
    expect(wrapper.text()).toContain('基础二维码')
    expect(wrapper.text()).toContain('自定义样式')
    expect(wrapper.text()).toContain('Logo 二维码')
    expect(wrapper.text()).toContain('失效状态')
    expect(wrapper.text()).toContain('内容：https://example.com/z-admin')
  })

  it('点击二维码 → 「点击了二维码」；下载按钮 → 下载说明', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const info = vi.spyOn(Message, 'info').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    await wrapper.findAll('.qrcode')[0].trigger('click')
    expect(success).toHaveBeenCalledWith('点击了二维码')

    const downloadButton = wrapper.findAll('button').find(b => b.text() === '下载提示')!
    await downloadButton.trigger('click')
    expect(info).toHaveBeenCalledWith('请点击基础示例卡片内的下载按钮，或调用实例 download() 方法')

    success.mockRestore()
    info.mockRestore()
  })

  it('尺寸与前景色联动：尺寸透传、颜色进入二维码配置', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', 260)
    await Promise.resolve()
    expect(wrapper.findAll('.qrcode')[1].attributes('style')).toContain('width: 260px')

    await wrapper.find('input[type="color"]').setValue('#123456')
    expect(mockedToDataURL).toHaveBeenCalledWith(
      'https://example.com/z-admin',
      expect.objectContaining({ color: { dark: '#123456', light: '#ffffff' } }),
    )
  })

  it('纠错级别按钮：点击 H 后该按钮高亮并透传 level', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    const levelButton = (label: string) => wrapper.findAll('button').find(b => b.text() === label)!

    expect(levelButton('M').classes()).toContain('ivu-btn-primary')
    await levelButton('H').trigger('click')

    expect(levelButton('H').classes()).toContain('ivu-btn-primary')
    expect(levelButton('M').classes()).not.toContain('ivu-btn-primary')
    expect(mockedToDataURL).toHaveBeenCalledWith(
      'https://example.com/z-admin',
      expect.objectContaining({ errorCorrectionLevel: 'H' }),
    )
  })

  it('Logo 开关：关闭后不再渲染 logo 图', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    expect(wrapper.findAll('.qrcode__logo')).toHaveLength(1)
    wrapper.findAllComponents(Switch)[0].vm.$emit('update:modelValue', false)
    await Promise.resolve()

    expect(wrapper.findAll('.qrcode__logo')).toHaveLength(0)
  })

  it('失效开关：打开后展示遮罩与「二维码已过期」', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)

    expect(wrapper.find('.qrcode__mask').exists()).toBe(false)
    wrapper.findAllComponents(Switch)[1].vm.$emit('update:modelValue', true)
    await Promise.resolve()

    const mask = wrapper.find('.qrcode__mask')
    expect(mask.exists()).toBe(true)
    expect(mask.text()).toContain('二维码已过期')
  })

  it('纠错级别四个按钮都可切换（L / M / Q 分支）', async () => {
    const { wrapper } = await mountWithPlugins(QrCodeDemo)
    const levelButton = (label: string) => wrapper.findAll('button').find(b => b.text() === label)!

    await levelButton('L').trigger('click')
    expect(levelButton('L').classes()).toContain('ivu-btn-primary')

    await levelButton('M').trigger('click')
    expect(levelButton('M').classes()).toContain('ivu-btn-primary')

    await levelButton('Q').trigger('click')
    expect(levelButton('Q').classes()).toContain('ivu-btn-primary')
  })
})
