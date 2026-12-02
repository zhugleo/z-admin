/**
 * Upload 演示页测试：初始 modelValue 回显、自定义 request 上传闭环（模拟进度 + URL 回填）、
 * 格式 / 大小校验拦截。
 */
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Message, Upload as IViewUpload } from 'view-ui-plus'
import UploadDemo from '@/views/demo/upload-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

function makeFile(name: string, size = 1024): File {
  return new File([new ArrayBuffer(size)], name, { type: 'application/octet-stream' })
}

function beforeUploadOf(wrapper: Awaited<ReturnType<typeof mountWithPlugins>>['wrapper']) {
  return wrapper.findComponent(IViewUpload).props('beforeUpload') as (file: File) => boolean
}

beforeEach(() => {
  vi.spyOn(Message, 'info').mockImplementation(() => undefined as never)
  vi.spyOn(Message, 'warning').mockImplementation(() => undefined as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('demo · Upload 示例页', () => {
  it('初始 modelValue 回显文件名与提示文案', async () => {
    const { wrapper } = await mountWithPlugins(UploadDemo)

    expect(wrapper.find('.re-upload__name').text()).toBe('image-demo-1.jpg')
    expect(wrapper.text()).toContain('支持 jpg/png，单文件不超过 2MB，最多 3 个')
    expect(wrapper.text()).toContain('modelValue：')
  })

  it('自定义 request：校验通过后接管上传，resolve 后回填 URL 并提示', async () => {
    vi.useFakeTimers()
    const { wrapper } = await mountWithPlugins(UploadDemo)

    // 配置了 request 时 before-upload 必须返回 false（阻止 iView 原生上传）
    expect(beforeUploadOf(wrapper)(makeFile('avatar.png'))).toBe(false)

    await vi.advanceTimersByTimeAsync(1500)
    await nextTick()

    const cdnUrl = 'https://cdn.example.com/uploads/avatar.png'
    expect(Message.info).toHaveBeenCalledWith('已上传：avatar.png')
    // v-model 已同步：页面底部展示新的 modelValue 列表
    expect(wrapper.text()).toContain(cdnUrl)
  })

  it('格式不合法：拦截上传且不发起 request', async () => {
    const { wrapper } = await mountWithPlugins(UploadDemo)

    expect(beforeUploadOf(wrapper)(makeFile('doc.pdf'))).toBe(false)
    expect(Message.warning).toHaveBeenCalledWith('文件格式不正确，仅支持 jpg / jpeg / png')
  })

  it('文件超过 2MB：拦截上传', async () => {
    const { wrapper } = await mountWithPlugins(UploadDemo)

    expect(beforeUploadOf(wrapper)(makeFile('big.jpg', 3 * 1024 * 1024))).toBe(false)
    expect(Message.warning).toHaveBeenCalledWith('文件大小超出 2MB 限制')
  })
})
