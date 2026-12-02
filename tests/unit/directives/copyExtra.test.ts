/**
 * v-copy 指令的失败反馈与生命周期分支：
 * 默认失败提示、自定义 errorText、自定义 error 回调接管、binding 更新、卸载后解绑。
 */
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { Message } from 'view-ui-plus'
import { copyDirective, type CopyBinding } from '@/directives/copy'
import { copyText } from '@/utils/clipboard'

vi.mock('@/utils/clipboard', () => ({ copyText: vi.fn() }))

const mockedCopyText = vi.mocked(copyText)

/** 绑定值可变的宿主：用来驱动指令 updated 钩子 */
const value = ref<CopyBinding>('第一段')

const Host = defineComponent({
  name: 'CopyHost',
  setup() {
    return () =>
      withDirectives(h('button', { class: 'copy-btn', type: 'button' }, '复制'), [
        [copyDirective, value.value],
      ])
  },
})

describe('v-copy / 失败与生命周期', () => {
  beforeEach(() => {
    value.value = '第一段'
    mockedCopyText.mockReset()
  })

  it('未传 error 回调时弹默认失败提示', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    mockedCopyText.mockRejectedValueOnce(new Error('denied'))

    const wrapper = mount(Host)
    await wrapper.get('button').trigger('click')
    await nextTick()

    expect(error).toHaveBeenCalledWith('复制失败，请手动选择文本')
    error.mockRestore()
  })

  it('errorText 覆盖默认失败提示', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    mockedCopyText.mockRejectedValueOnce(new Error('denied'))
    value.value = { text: '编号', errorText: '编号复制失败' }

    const wrapper = mount(Host)
    await wrapper.get('button').trigger('click')
    await nextTick()

    expect(error).toHaveBeenCalledWith('编号复制失败')
    error.mockRestore()
  })

  it('传入 error 回调时不再弹默认提示', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    const onError = vi.fn()
    mockedCopyText.mockRejectedValueOnce(new Error('denied'))
    value.value = { text: '编号', error: onError }

    const wrapper = mount(Host)
    await wrapper.get('button').trigger('click')
    await nextTick()

    expect(onError).toHaveBeenCalledTimes(1)
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('binding 更新后复制新文本', async () => {
    mockedCopyText.mockResolvedValue(undefined)
    value.value = { text: '旧文本', success: () => undefined }

    const wrapper = mount(Host)
    value.value = { text: '新文本', success: () => undefined }
    await nextTick()
    await wrapper.get('button').trigger('click')
    await nextTick()

    expect(mockedCopyText).toHaveBeenCalledWith('新文本')
  })

  it('卸载后点击不再触发复制', async () => {
    mockedCopyText.mockResolvedValue(undefined)
    const wrapper = mount(Host)
    const el = wrapper.get('button').element as HTMLElement

    wrapper.unmount()
    el.click()

    expect(mockedCopyText).not.toHaveBeenCalled()
  })
})
