/**
 * Barcode 组件测试：mock jsbarcode 断言渲染调用与选项透传，
 * 覆盖默认渲染 / format / displayValue / 样式选项 / value 变化 / 导出与事件。
 */
import { describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import Barcode from '@/components/Barcode'
import type { BarcodeInstance } from '@/components/Barcode'
import JsBarcode from 'jsbarcode'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('jsbarcode', () => ({
  default: vi.fn(),
}))

const mockedJsBarcode = vi.mocked(JsBarcode)

async function mountBarcode(props: Record<string, unknown> = {}) {
  const { wrapper } = await mountWithPlugins(Barcode, { props })
  return wrapper
}

describe('Barcode 组件', () => {
  it('默认渲染 svg 并调用 jsbarcode 渲染', async () => {
    const wrapper = await mountBarcode({ value: 'ABC-123' })
    const svg = wrapper.find('svg.barcode__svg')
    expect(svg.exists()).toBe(true)
    expect(mockedJsBarcode).toHaveBeenCalledTimes(1)
    expect(mockedJsBarcode).toHaveBeenCalledWith(
      svg.element,
      'ABC-123',
      expect.objectContaining({ format: 'CODE128', displayValue: true }),
    )
  })

  it('format 传入并被透传', async () => {
    const wrapper = await mountBarcode({ value: '1234567890128', format: 'EAN13' })
    expect(mockedJsBarcode).toHaveBeenCalledWith(
      wrapper.find('svg.barcode__svg').element,
      '1234567890128',
      expect.objectContaining({ format: 'EAN13' }),
    )
  })

  it('displayValue=false 与样式选项透传', async () => {
    const wrapper = await mountBarcode({
      value: 'ABC',
      displayValue: false,
      width: 3,
      height: 80,
      lineColor: '#ff0000',
      background: '#eeeeee',
      fontSize: 16,
      margin: 5,
      textMargin: 4,
    })
    expect(mockedJsBarcode).toHaveBeenCalledWith(
      wrapper.find('svg.barcode__svg').element,
      'ABC',
      expect.objectContaining({
        displayValue: false,
        width: 3,
        height: 80,
        lineColor: '#ff0000',
        background: '#eeeeee',
        fontSize: 16,
        margin: 5,
        textMargin: 4,
      }),
    )
  })

  it('value 变化触发重新生成', async () => {
    const wrapper = await mountBarcode({ value: 'OLD' })
    expect(mockedJsBarcode).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ value: 'NEW' })
    await flushPromises()
    expect(mockedJsBarcode).toHaveBeenCalledTimes(2)
    expect(mockedJsBarcode).toHaveBeenLastCalledWith(
      wrapper.find('svg.barcode__svg').element,
      'NEW',
      expect.anything(),
    )
  })

  it('暴露 toDataURL 返回 SVG dataURL', async () => {
    const wrapper = await mountBarcode({ value: 'ABC' })
    const vm = wrapper.vm as unknown as BarcodeInstance
    expect(vm.toDataURL()).toMatch(/^data:image\/svg\+xml;charset=utf-8,/)
  })

  it('暴露 download 触发下载', async () => {
    const wrapper = await mountBarcode({ value: 'ABC' })
    const vm = wrapper.vm as unknown as BarcodeInstance
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vm.download('my-code.svg')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })

  it('渲染完成触发 render 事件并携带 dataURL', async () => {
    const wrapper = await mountBarcode({ value: 'ABC' })
    expect(wrapper.emitted('render')).toHaveLength(1)
    const dataURL = (wrapper.emitted('render')?.[0] as string[])[0]
    expect(dataURL).toMatch(/^data:image\/svg\+xml/)
  })

  it('点击触发 click 事件', async () => {
    const wrapper = await mountBarcode({ value: 'ABC' })
    await wrapper.find('.barcode').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect((wrapper.emitted('click')?.[0] as MouseEvent[])[0]).toBeInstanceOf(MouseEvent)
  })
})
