/**
 * Upload 补充分支：预览弹窗、上传中条目删除、模拟进度条、原生响应 URL 提取的
 * 四种形态（纯字符串 / url / data.url / data 字符串）与 error 回退。
 */
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Upload as IViewUpload, Message } from 'view-ui-plus'
import ReUpload from '@/components/Upload'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

function makeFile(name: string, size = 16): File {
  return new File([new ArrayBuffer(size)], name, { type: 'application/octet-stream' })
}

interface UploadExposed {
  clearFiles: () => void
  fileList: Array<{ name: string; percent?: number; status: string }>
}

async function mountUpload(props: Record<string, unknown> = {}) {
  return mountWithPlugins(ReUpload, { props })
}

function onSuccessOf(wrapper: Awaited<ReturnType<typeof mountUpload>>['wrapper']) {
  return wrapper.findComponent(IViewUpload).props('onSuccess') as (
    response: unknown,
    file: { name?: string },
  ) => void
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Upload / 预览', () => {
  it('点击预览图标：弹窗展示对应图片地址', async () => {
    const { wrapper } = await mountUpload({ modelValue: ['http://cdn.example.com/a.png'] })
    await wrapper.find('.ivu-icon-ios-eye-outline').trigger('click')
    await nextTick()

    const preview = document.body.querySelector('.re-upload__preview') as HTMLImageElement | null
    expect(preview?.getAttribute('src')).toBe('http://cdn.example.com/a.png')
  })
})

describe('Upload / 上传中条目', () => {
  it('上传中条目可删除：仅从上传队列移除，不触发 v-model 与 remove', async () => {
    const request = vi.fn(() => new Promise<string>(() => undefined))
    const { wrapper } = await mountUpload({ request })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    beforeUpload(makeFile('pending.png'))
    await nextTick()

    const items = wrapper.findAll('.re-upload__item')
    expect(items).toHaveLength(1)
    expect(wrapper.find('.re-upload__progress').exists()).toBe(true)

    await wrapper.find('.ivu-icon-ios-trash-outline').trigger('click')
    await nextTick()
    expect(wrapper.findAll('.re-upload__item')).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('remove')).toBeUndefined()
  })

  it('模拟进度：每 200ms 递增 10%，成功后置 100 并进入完成列表', async () => {
    vi.useFakeTimers()
    let resolveRequest: (url: string) => void = () => undefined
    const request = vi.fn(
      () =>
        new Promise<string>(resolve => {
          resolveRequest = resolve
        }),
    )
    const { wrapper } = await mountUpload({ request })
    const beforeUpload = wrapper.findComponent(IViewUpload).props('beforeUpload') as (
      f: File,
    ) => boolean
    beforeUpload(makeFile('progress.png'))
    await nextTick()

    const vm = wrapper.vm as unknown as UploadExposed
    expect(vm.fileList[0].percent).toBe(0)
    vi.advanceTimersByTime(200)
    expect(vm.fileList[0].percent).toBe(10)
    vi.advanceTimersByTime(1600)
    // 上限 90%，不会越过终态
    expect(vm.fileList[0].percent).toBe(90)

    resolveRequest('http://cdn.example.com/progress.png')
    await vi.waitFor(() => expect(wrapper.emitted('success')).toHaveLength(1))
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([
      ['http://cdn.example.com/progress.png'],
    ])
    // 成功后上传队列清空，结果通过 success 事件交付父组件
    expect(wrapper.emitted('success')?.[0]).toEqual([
      expect.objectContaining({
        name: 'progress.png',
        url: 'http://cdn.example.com/progress.png',
        status: 'finished',
        percent: 100,
      }),
    ])
  })
})

describe('Upload / 原生响应 URL 提取', () => {
  it('响应为纯字符串：直接作为文件地址', async () => {
    const { wrapper } = await mountUpload({ modelValue: [] })
    onSuccessOf(wrapper)('http://cdn.example.com/plain.png', { name: 'plain.png' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([
      ['http://cdn.example.com/plain.png'],
    ])
  })

  it('响应为 { data: { url } }：取嵌套 url', async () => {
    const { wrapper } = await mountUpload({ modelValue: [] })
    onSuccessOf(wrapper)(
      { data: { url: 'http://cdn.example.com/nested.png', size: 1 } },
      { name: 'n.png' },
    )
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([
      ['http://cdn.example.com/nested.png'],
    ])
  })

  it('响应为 { data: "字符串" }：取 data 本身', async () => {
    const { wrapper } = await mountUpload({ modelValue: [] })
    onSuccessOf(wrapper)({ data: 'http://cdn.example.com/str.png' }, { name: 's.png' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['http://cdn.example.com/str.png']])
  })

  it('响应无地址：提示错误并 emit error，不更新 v-model', async () => {
    const errorSpy = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    const { wrapper } = await mountUpload({ modelValue: [] })
    onSuccessOf(wrapper)({ data: { size: 1 } }, { name: 'no-url.png' })
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('no-url.png'))
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
