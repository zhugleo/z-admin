/**
 * Barcode 演示页测试：基础条码渲染、格式切换后按格式填充示例内容、
 * 样式定制（高度/条宽/颜色/显示数字）透传给 Barcode。
 *
 * jsbarcode 在 jsdom 下依赖 SVG 文本测量，这里只桩掉底层渲染库，
 * 演示页与 Barcode 封装逻辑保持真实执行。
 */
import { describe, expect, it, vi } from 'vitest'
import { InputNumber, Message, Option, Select, Switch } from 'view-ui-plus'
import { Barcode } from '@/components'
import BarcodeDemo from '@/views/demo/barcode-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

vi.mock('jsbarcode', () => ({
  default: vi.fn((_el: unknown, value: string) => {
    // 模拟非法内容渲染失败，用于覆盖 Barcode 的 catch 分支
    if (value === 'BAD') throw new Error('invalid barcode')
  }),
}))

async function changeFormat(
  wrapper: Awaited<ReturnType<typeof mountWithPlugins>>['wrapper'],
  format: string,
): Promise<void> {
  wrapper.findComponent(Select).vm.$emit('update:modelValue', format)
  await Promise.resolve()
}

describe('demo · Barcode 示例页', () => {
  it('挂载即生成两条条形码并提示生成成功', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(BarcodeDemo)

    expect(wrapper.findAll('svg.barcode__svg')).toHaveLength(2)
    expect(success).toHaveBeenCalledWith('条形码已生成')
    expect(wrapper.text()).toContain('当前格式：CODE128，内容：ZADMIN2026')
    success.mockRestore()
  })

  it('格式切换 + 按格式填充示例：EAN13 / EAN8 / UPC / ITF14 与默认格式', async () => {
    const { wrapper } = await mountWithPlugins(BarcodeDemo)
    const fillButton = () =>
      wrapper.findAll('button').find(button => button.text() === '按格式填充示例内容')!

    const cases: Array<[string, string]> = [
      ['EAN13', '5901234123457'],
      ['EAN8', '96385074'],
      ['UPC', '123456789999'],
      ['ITF14', '15400141288763'],
      ['CODE39', 'ZADMIN2026'],
    ]

    for (const [format, content] of cases) {
      await changeFormat(wrapper, format)
      await fillButton().trigger('click')
      expect(wrapper.text()).toContain(`当前格式：${format}，内容：${content}`)
      expect(wrapper.findComponent(Barcode).props('format')).toBe(format)
    }
  })

  it('输入框修改内容后 Barcode 的 value 同步', async () => {
    const { wrapper } = await mountWithPlugins(BarcodeDemo)

    const contentInput = wrapper.find('input[placeholder="输入条形码内容"]')
    await contentInput.setValue('CUSTOM-001')

    expect(wrapper.findComponent(Barcode).props('value')).toBe('CUSTOM-001')
    expect(wrapper.text()).toContain('内容：CUSTOM-001')
  })

  it('样式定制：高度 / 条宽 / 颜色 / 显示数字透传给 Barcode', async () => {
    const { wrapper } = await mountWithPlugins(BarcodeDemo)

    const numbers = wrapper.findAllComponents(InputNumber)
    numbers[0].vm.$emit('update:modelValue', 160)
    numbers[1].vm.$emit('update:modelValue', 3)
    await wrapper.find('input[type="color"]').setValue('#ff0000')
    wrapper.findComponent(Switch).vm.$emit('update:modelValue', false)
    await Promise.resolve()

    const styled = wrapper.findAllComponents(Barcode)[1]
    expect(styled.props()).toMatchObject({
      height: 160,
      width: 3,
      lineColor: '#ff0000',
      displayValue: false,
    })
  })

  it('内容非法导致渲染失败：不提示生成成功', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = await mountWithPlugins(BarcodeDemo)
    success.mockClear()

    await wrapper.find('input[placeholder="输入条形码内容"]').setValue('BAD')
    await Promise.resolve()

    expect(success).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('格式下拉提供全部 9 种条码格式选项', async () => {
    const { wrapper } = await mountWithPlugins(BarcodeDemo)

    const select = wrapper.findComponent(Select)
    expect(select.props('modelValue')).toBe('CODE128')
    expect(wrapper.findAllComponents(Option)).toHaveLength(9)
  })
})
