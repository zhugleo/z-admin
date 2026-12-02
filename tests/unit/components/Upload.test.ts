/**
 * Upload 组件测试：文件列表渲染 / 删除与 v-model 同步 / 校验拦截 /
 * 原生上传与自定义 request 两条链路 / 禁用与数量上限 / expose API。
 */
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { Upload as IViewUpload } from 'view-ui-plus'
import ReUpload from '@/components/Upload'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

function makeFile(name: string, size = 1024): File {
  // File.size 由内容长度决定，用指定字节的缓冲区保证校验用例真实生效
  return new File([new ArrayBuffer(size)], name, { type: 'application/octet-stream' })
}

async function mountUpload(props: Record<string, unknown> = {}) {
  return mountWithPlugins(ReUpload, { props })
}

describe('Upload 组件', () => {
  it('modelValue 渲染文件列表，文件名取 URL basename（去参数）', async () => {
    const { wrapper } = await mountUpload({
      modelValue: ['http://cdn.example.com/a/b/photo%20one.png?token=x'],
    })
    const items = wrapper.findAll('.re-upload__item')
    expect(items).toHaveLength(1)
    expect(wrapper.find('.re-upload__name').text()).toBe('photo one.png')
  })

  it('删除：点击删除图标 → update:modelValue 过滤该 URL + remove 事件', async () => {
    const { wrapper } = await mountUpload({
      modelValue: ['http://cdn.example.com/a.png', 'http://cdn.example.com/b.png'],
    })
    await wrapper.findAll('.ivu-icon-ios-trash-outline')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['http://cdn.example.com/b.png']])
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('禁用态：不渲染删除图标', async () => {
    const { wrapper } = await mountUpload({
      modelValue: ['http://cdn.example.com/a.png'],
      disabled: true,
    })
    expect(wrapper.find('.ivu-icon-ios-trash-outline').exists()).toBe(false)
  })

  it('tip 提示文案渲染', async () => {
    const { wrapper } = await mountUpload({ modelValue: [], tip: '单个不超过 5MB' })
    expect(wrapper.find('.re-upload__tip').text()).toBe('单个不超过 5MB')
  })

  it('达到 maxCount：选择文件按钮禁用', async () => {
    const { wrapper } = await mountUpload({
      modelValue: ['http://a/1.png', 'http://a/2.png'],
      maxCount: 2,
    })
    const buttons = wrapper.findAll('button')
    const hasDisabled = buttons.some(b => b.attributes('disabled') !== undefined)
    expect(hasDisabled).toBe(true)
  })

  it('校验：格式不在 format 白名单 → before-upload 拦截（返回 false）', async () => {
    const { wrapper } = await mountUpload({ format: ['jpg', 'png'] })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    expect(beforeUpload(makeFile('doc.pdf'))).toBe(false)
  })

  it('校验：文件超过 maxSize → 拦截', async () => {
    const { wrapper } = await mountUpload({ maxSize: 1 })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    expect(beforeUpload(makeFile('big.bin', 2 * 1024 * 1024))).toBe(false)
  })

  it('校验：数量达到 maxCount → 拦截', async () => {
    const { wrapper } = await mountUpload({
      modelValue: ['http://a/1.png'],
      maxCount: 1,
    })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    expect(beforeUpload(makeFile('one-more.png'))).toBe(false)
  })

  it('校验通过且未配置 request → 放行原生上传（返回 true）', async () => {
    const { wrapper } = await mountUpload({})
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    expect(beforeUpload(makeFile('ok.bin'))).toBe(true)
  })

  it('原生上传成功：on-success 从响应提取 URL 并同步 v-model', async () => {
    const { wrapper } = await mountUpload({ modelValue: [] })
    const inner = wrapper.findComponent(IViewUpload)
    // view-ui-plus Upload 的 on-success 是函数 prop（不发事件），直接调用
    const onSuccess = inner.props('onSuccess') as (
      response: unknown,
      file: { name?: string },
    ) => void
    onSuccess({ url: 'http://cdn.example.com/b.png' }, { name: 'b.png' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['http://cdn.example.com/b.png']])
    expect(wrapper.emitted('success')?.[0]).toEqual([
      { name: 'b.png', url: 'http://cdn.example.com/b.png', status: 'finished', percent: 100 },
    ])
  })

  it('原生上传成功但响应无 URL → error 事件，不更新 v-model', async () => {
    const { wrapper } = await mountUpload({ modelValue: [] })
    const inner = wrapper.findComponent(IViewUpload)
    const onSuccess = inner.props('onSuccess') as (
      response: unknown,
      file: { name?: string },
    ) => void
    onSuccess({ code: 500 }, { name: 'c.png' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('error')).toHaveLength(1)
  })

  it('原生上传失败：on-error → error 事件', async () => {
    const { wrapper } = await mountUpload({})
    ;(wrapper.findComponent(IViewUpload).props('onError') as (error: unknown) => void)(
      new Error('net'),
    )
    expect(wrapper.emitted('error')).toHaveLength(1)
  })

  it('自定义 request：before-upload 接管上传（返回 false），成功后同步 v-model', async () => {
    const request = vi.fn().mockResolvedValue('http://cdn.example.com/uploaded.png')
    const { wrapper } = await mountUpload({ request })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    expect(beforeUpload(makeFile('up.png'))).toBe(false)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([
      ['http://cdn.example.com/uploaded.png'],
    ])
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('自定义 request 失败：error 事件且不更新 v-model', async () => {
    const request = vi.fn().mockRejectedValue(new Error('upload fail'))
    const { wrapper } = await mountUpload({ request })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    beforeUpload(makeFile('bad.png'))
    await vi.waitFor(() => expect(wrapper.emitted('error')).toHaveLength(1))
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('clearFiles（expose）：清空 v-model', async () => {
    const { wrapper } = await mountUpload({ modelValue: ['http://a/1.png'] })
    ;(wrapper.vm as unknown as { clearFiles: () => void }).clearFiles()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[]])
  })

  it('fileList（expose）：finished 与 modelValue 一致', async () => {
    const { wrapper } = await mountUpload({ modelValue: ['http://a/1.png'] })
    const fileList = (wrapper.vm as unknown as { fileList: Array<{ name: string }> }).fileList
    expect(fileList).toHaveLength(1)
    expect(fileList[0].name).toBe('1.png')
  })
})
