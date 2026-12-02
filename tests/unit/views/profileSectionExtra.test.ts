/**
 * ProfileSection 补充分支：无昵称/账号时的占位展示、头像上传的失败反馈两条路径、
 * 以及表单四类输入写回 profileForm 后随保存一起提交。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { Input, Message, Upload } from 'view-ui-plus'
import ProfileSection from '@/views/user/profile/components/ProfileSection.vue'
import ReAvatar from '@/components/ReAvatar'
import { uploadFile } from '@/api/upload'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@/api/upload', () => ({ uploadFile: vi.fn() }))

const mockedUpload = vi.mocked(uploadFile)

function pngFile(name = 'avatar.png', size = 1024): File {
  return new File([new Uint8Array(size)], name, { type: 'image/png' })
}

describe('ProfileSection / 补充分支', () => {
  it('昵称与账号都为空时头像区显示「未登录」', async () => {
    const { wrapper } = await mountWithPlugins(ProfileSection, {
      initialState: { user: { nickname: '', username: '', avatar: '' } },
    })

    expect(wrapper.findComponent(ReAvatar).props('name')).toBe('未登录')
  })

  it('上传接口返回失败且无 message 时使用默认提示', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    mockedUpload.mockResolvedValueOnce({ code: 500, message: '', data: null } as never)

    const { wrapper } = await mountWithPlugins(ProfileSection)
    wrapper.findComponent(Upload).props('beforeUpload')!(pngFile())
    await flushPromises()

    expect(error).toHaveBeenCalledWith('头像上传失败')
    error.mockRestore()
  })

  it('上传请求异常时提示稍后重试', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    mockedUpload.mockRejectedValueOnce(new Error('network'))

    const { wrapper } = await mountWithPlugins(ProfileSection)
    wrapper.findComponent(Upload).props('beforeUpload')!(pngFile())
    await flushPromises()

    expect(error).toHaveBeenCalledWith('头像上传失败，请稍后重试')
    error.mockRestore()
  })

  it('四项输入写回后随保存一起提交（去除首尾空格）', async () => {
    const { wrapper, pinia } = await mountWithPlugins(ProfileSection)
    const userStore = useUserStore(pinia)
    const inputs = wrapper.findAllComponents(Input)

    inputs[0].vm.$emit('update:modelValue', ' 新昵称 ')
    inputs[1].vm.$emit('update:modelValue', ' me@example.com ')
    inputs[2].vm.$emit('update:modelValue', ' 13800000000 ')
    inputs[3].vm.$emit('update:modelValue', ' 一句话简介 ')
    await flushPromises()

    await wrapper.find('.profile-submit').trigger('click')
    await flushPromises()

    expect(userStore.updateProfile).toHaveBeenCalledWith({
      nickname: '新昵称',
      email: 'me@example.com',
      phone: '13800000000',
      bio: '一句话简介',
    })
  })
})
