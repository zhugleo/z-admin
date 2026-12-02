/**
 * Upload 补充分支：未传 modelValue 时的空列表、URL 去查询串推导文件名、
 * 拖拽形态、原生上传响应缺少地址、以及数量上限按 0 起的计数兜底。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { Message, Upload } from 'view-ui-plus'
import ReUpload from '@/components/Upload'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('Upload / 补充分支', () => {
  it('modelValue 传 null 时按空列表处理，且仍可继续上传', async () => {
    const { wrapper } = await mountWithPlugins(ReUpload, {
      props: { maxCount: 3, modelValue: null },
    })

    expect(wrapper.findAll('.re-upload__item')).toHaveLength(0)
    // modelValue 为 null 时按 0 个已选文件计数，不会误判超限
    expect(wrapper.findComponent(Upload).props('beforeUpload')!(new File(['x'], 'a.png'))).toBe(
      true,
    )
  })

  it('已选文件数量达到上限时拦截并提示', async () => {
    const warning = vi.spyOn(Message, 'warning').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(ReUpload, {
      props: { maxCount: 1, modelValue: ['/files/a.png'] },
    })

    const beforeUpload = wrapper.findComponent(Upload).props('beforeUpload')!
    expect(beforeUpload(new File(['x'], 'b.png'))).toBe(false)
    expect(warning).toHaveBeenCalledWith('最多上传 1 个文件')
    warning.mockRestore()
  })

  it('文件名由 URL 推导：去掉查询串并解码', async () => {
    const { wrapper } = await mountWithPlugins(ReUpload, {
      props: { modelValue: ['/files/%E6%8A%A5%E5%91%8A.pdf?v=2'] },
    })

    expect(wrapper.text()).toContain('报告.pdf')
  })

  it('拖拽形态渲染拖拽区文案', async () => {
    const { wrapper } = await mountWithPlugins(ReUpload, { props: { drag: true } })

    expect(wrapper.findComponent(Upload).props('type')).toBe('drag')
    expect(wrapper.text()).toContain('点击或拖拽文件到此处上传')
  })

  it('原生上传响应中没有地址时提示并抛出 error 事件', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(ReUpload, { props: { modelValue: null } })

    wrapper.findComponent(Upload).props('onSuccess')!({ code: 500 }, { name: 'a.png' })
    await flushPromises()

    expect(error).toHaveBeenCalledWith('文件 a.png 上传失败：响应中未找到文件地址')
    expect(wrapper.emitted('error')).toHaveLength(1)
    error.mockRestore()
  })

  it('原生上传成功时把响应地址追加到 modelValue', async () => {
    const { wrapper } = await mountWithPlugins(ReUpload, { props: { modelValue: null } })

    wrapper.findComponent(Upload).props('onSuccess')!(
      { data: { url: '/files/x.png' } },
      { name: 'x.png' },
    )
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['/files/x.png']])
  })

  it('自定义上传返回空地址时仍按成功写入（交由后端兜底）', async () => {
    const request = vi.fn(() => Promise.resolve(''))
    const { wrapper } = await mountWithPlugins(ReUpload, {
      props: { request, maxCount: 5, modelValue: null },
    })

    wrapper.findComponent(Upload).props('beforeUpload')!(new File(['x'], 'c.png'))
    await flushPromises()

    expect(request).toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['']])
  })
})
