/**
 * Barcode 补充分支：渲染失败（非法 value / 库抛错）时清空画布并 emit 空串，
 * 以及未挂载 SVG 时导出的降级行为。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import Barcode from '@/components/Barcode'
import type { BarcodeInstance } from '@/components/Barcode'
import JsBarcode from 'jsbarcode'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('jsbarcode', () => ({
  default: vi.fn(),
}))

const mockedJsBarcode = vi.mocked(JsBarcode)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Barcode / 渲染失败降级', () => {
  it('库抛错：清空 SVG 子节点、告警并 emit 空 dataURL', async () => {
    mockedJsBarcode.mockImplementationOnce(() => {
      throw new Error('Invalid value for EAN13')
    })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { wrapper } = await mountWithPlugins(Barcode, {
      props: { value: 'bad-value', format: 'EAN13' },
    })

    expect(warnSpy).toHaveBeenCalledWith('[Barcode] 渲染失败：', expect.any(Error))
    expect(wrapper.emitted('render')).toEqual([['']])
    expect(wrapper.find('svg.barcode__svg').element.childNodes).toHaveLength(0)
  })

  it('value 变化后恢复正常渲染', async () => {
    mockedJsBarcode.mockImplementationOnce(() => {
      throw new Error('boom')
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { wrapper } = await mountWithPlugins(Barcode, { props: { value: 'A' } })
    await wrapper.setProps({ value: 'B' })

    const renders = wrapper.emitted('render') as string[][]
    expect(renders[0]).toEqual([''])
    expect(renders[1]?.[0]).toMatch(/^data:image\/svg\+xml/)
    expect(mockedJsBarcode).toHaveBeenCalledTimes(2)
  })

  it('卸载后 toDataURL 没有 SVG 可序列化：返回空串', async () => {
    const { wrapper } = await mountWithPlugins(Barcode, { props: { value: 'ABC' } })
    const vm = wrapper.vm as unknown as BarcodeInstance

    wrapper.unmount()
    expect(vm.toDataURL()).toBe('')
  })

  it('download 未传文件名且 value 为空：使用 barcode-barcode.svg', async () => {
    const { wrapper } = await mountWithPlugins(Barcode, { props: { value: '' } })
    const vm = wrapper.vm as unknown as BarcodeInstance

    let downloaded = ''
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download
    })

    vm.download()
    expect(clickSpy).toHaveBeenCalled()
    expect(downloaded).toBe('barcode-barcode.svg')
  })
})
