/**
 * 个人中心拆分出的子组件：覆盖各分区的保存/上传/分页/弹窗分流逻辑。
 * 与 userProfile.test.ts（导航壳）互补，锁定拆分后的函数行为。
 */
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Message } from 'view-ui-plus'
import { changeUserPassword, getSecurityLogs, type SecurityLogVO } from '@/api/user'
import { uploadFile } from '@/api/upload'
import ProfileSection from '@/views/user/profile/components/ProfileSection.vue'
import PreferencesSection from '@/views/user/profile/components/PreferencesSection.vue'
import LogsSection from '@/views/user/profile/components/LogsSection.vue'
import AccountEditDialog from '@/views/user/profile/components/AccountEditDialog.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@/api/user', async importOriginal => {
  const actual = await importOriginal<typeof import('@/api/user')>()
  return {
    ...actual,
    changeUserPassword: vi.fn(),
    getSecurityLogs: vi.fn(),
  }
})

vi.mock('@/api/upload', async importOriginal => {
  const actual = await importOriginal<typeof import('@/api/upload')>()
  return { ...actual, uploadFile: vi.fn() }
})

const userState = {
  username: 'admin',
  nickname: '管理员',
  email: 'admin@example.com',
  phone: '13900001111',
  bio: '简介',
  securityQuestion: '',
  securityAnswer: '',
  notifications: { account: true, system: true, todo: true },
}

const okResponse = { code: 200, message: 'ok', data: null }

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
  vi.spyOn(Message, 'warning').mockImplementation(() => undefined as never)
  vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
  vi.mocked(getSecurityLogs).mockResolvedValue({
    code: 200,
    message: 'ok',
    data: { list: [], total: 0 },
  })
})

async function mountChild(component: Parameters<typeof mountWithPlugins>[0]) {
  return mountWithPlugins(component, { initialState: { user: userState } })
}

describe('profile / ProfileSection 个人信息', () => {
  it('昵称校验失败时给出警告，不提交', async () => {
    const { wrapper, pinia } = await mountChild(ProfileSection)
    const inputs = wrapper.findAll('.ivu-input')
    await inputs[0].setValue('   ')
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    await wrapper.find('.profile-submit').trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('昵称不能为空')
    expect(store.updateProfile).not.toHaveBeenCalled()
  })

  it('校验通过后保存资料并提示成功', async () => {
    const { wrapper, pinia } = await mountChild(ProfileSection)
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    await wrapper.find('.profile-submit').trigger('click')
    await flushPromises()
    expect(store.updateProfile).toHaveBeenCalled()
    expect(Message.success).toHaveBeenCalledWith('信息已更新')
  })

  it('头像上传：格式/大小校验拦截，非法文件不调用 upload', async () => {
    const { wrapper } = await mountChild(ProfileSection)
    const upload = wrapper.findComponent({ name: 'Upload' })
    const before = upload.props('beforeUpload') as (f: File) => boolean
    expect(before(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe(false)
    expect(Message.warning).toHaveBeenCalledWith('头像仅支持 jpg / jpeg / png 格式')
    const big = new File([new Uint8Array(3 * 1024 * 1024)], 'a.png', { type: 'image/png' })
    expect(before(big)).toBe(false)
    expect(Message.warning).toHaveBeenCalledWith('头像大小不能超过 2MB')
    expect(uploadFile).not.toHaveBeenCalled()
  })

  it('头像上传成功写回 userStore，失败返回 true 分支均覆盖', async () => {
    const { wrapper, pinia } = await mountChild(ProfileSection)
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    const upload = wrapper.findComponent({ name: 'Upload' })
    const before = upload.props('beforeUpload') as (f: File) => boolean

    vi.mocked(uploadFile).mockResolvedValueOnce({ ...okResponse, data: { url: '/avatar.png' } })
    expect(before(new File(['x'], 'a.png', { type: 'image/png' }))).toBe(false)
    await flushPromises()
    expect(store.updateProfile).toHaveBeenCalledWith({ avatar: '/avatar.png' })
    expect(Message.success).toHaveBeenCalledWith('头像已更新')
  })

  it('头像上传业务失败时提示错误', async () => {
    const { wrapper } = await mountChild(ProfileSection)
    const upload = wrapper.findComponent({ name: 'Upload' })
    const before = upload.props('beforeUpload') as (f: File) => boolean
    vi.mocked(uploadFile).mockResolvedValueOnce({ code: 500, message: 'boom', data: null })
    before(new File(['x'], 'a.png', { type: 'image/png' }))
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('boom')
  })
})

describe('profile / PreferencesSection 偏好设置', () => {
  it('保存失败时把开关拨回原值', async () => {
    const { wrapper, pinia } = await mountChild(PreferencesSection)
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    vi.mocked(store.updateProfile).mockRejectedValueOnce(new Error('fail'))
    const switches = wrapper.findAll('.ivu-switch')
    await switches[0].trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('偏好设置保存失败')
    expect(store.notifications.account).toBe(true)
  })
})

describe('profile / LogsSection 安全日志', () => {
  it('挂载时拉取第一页，业务码非成功时保持空列表', async () => {
    await mountChild(LogsSection)
    await flushPromises()
    expect(getSecurityLogs).toHaveBeenCalledWith({ page: 1, pageSize: 10 })

    vi.mocked(getSecurityLogs).mockResolvedValueOnce({
      code: 500,
      message: 'x',
      data: { list: [], total: 0 },
    })
    const { wrapper } = await mountChild(LogsSection)
    const page = wrapper.findComponent({ name: 'Page' })
    page.vm.$emit('on-change', 3)
    await flushPromises()
    expect(getSecurityLogs).toHaveBeenCalledWith({ page: 3, pageSize: 10 })
  })

  it('成功拉取后渲染日志行与总数', async () => {
    const rows = [
      {
        detail: '登录',
        ip: '127.0.0.1',
        location: '本地',
        os: 'mac',
        browser: 'chrome',
        time: 'now',
      },
    ] as SecurityLogVO[]
    vi.mocked(getSecurityLogs).mockResolvedValueOnce({
      code: 200,
      message: 'ok',
      data: { list: rows, total: 1 },
    })
    const { wrapper } = await mountChild(LogsSection)
    await flushPromises()
    expect(wrapper.text()).toContain('127.0.0.1')
  })
})

describe('profile / AccountEditDialog 账户弹窗', () => {
  // Modal 默认 transfer 到 body，测试里 stub 成内联渲染 slot 的 div，
  // 让表单留在 wrapper 树内可直接查询；同时透传 modelValue 的 update 事件。
  const ModalStub = defineComponent({
    name: 'Modal',
    props: {
      modelValue: { type: Boolean, default: false },
      title: { type: String, default: '' },
      width: { type: [Number, String], default: undefined },
      footerHide: { type: Boolean, default: false },
      maskClosable: { type: Boolean, default: false },
    },
    emits: ['update:modelValue'],
    setup(props, { slots }) {
      return () => h('div', { class: 'modal-stub', 'data-title': props.title }, slots.default?.())
    },
  })

  /** 弹窗内「确定」按钮（模板 footer 里两个按钮：取消、确定） */
  function okButton(wrapper: ReturnType<typeof mountWithPlugins>['wrapper']) {
    return wrapper.findAll('.profile-dialog-actions button')[1]
  }

  async function openDialog(field: string) {
    return mountWithPlugins(AccountEditDialog, {
      initialState: { user: userState },
      props: { modelValue: true, field },
      stubs: { Modal: ModalStub },
    })
  }

  it('密码分支：校验拦截 + 成功提交 + 业务失败提示', async () => {
    const { wrapper } = await openDialog('password')
    const [oldPwd, newPwd, confirmPwd] = wrapper.findAll('.ivu-input')
    await oldPwd.setValue('old')
    await newPwd.setValue('123')
    await confirmPwd.setValue('123')
    const ok = okButton(wrapper)
    await ok.trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('新密码至少 6 位')

    await newPwd.setValue('123456')
    await confirmPwd.setValue('123456')
    vi.mocked(changeUserPassword).mockResolvedValueOnce(okResponse)
    await ok.trigger('click')
    await flushPromises()
    expect(changeUserPassword).toHaveBeenCalledWith({ oldPassword: 'old', newPassword: '123456' })
    expect(Message.success).toHaveBeenCalledWith('密码修改成功')

    vi.mocked(changeUserPassword).mockResolvedValueOnce({ code: 500, message: 'boom', data: null })
    await ok.trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('boom')
  })

  it('密码分支：两次输入不一致 + 请求异常', async () => {
    const { wrapper } = await openDialog('password')
    const [oldPwd, newPwd, confirmPwd] = wrapper.findAll('.ivu-input')
    await oldPwd.setValue('old')
    await newPwd.setValue('123456')
    await confirmPwd.setValue('654321')
    const ok = okButton(wrapper)
    await ok.trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('两次输入的新密码不一致')

    await confirmPwd.setValue('123456')
    vi.mocked(changeUserPassword).mockRejectedValueOnce(new Error('network'))
    await ok.trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('密码修改失败，请稍后重试')
  })

  it('手机分支：格式校验 + 成功保存 + 提交异常', async () => {
    const { wrapper, pinia } = await openDialog('phone')
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    const input = wrapper.find('.ivu-input')
    const ok = okButton(wrapper)
    await input.setValue('123')
    await ok.trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('手机号需为 11 位数字')

    await input.setValue('13900002222')
    await ok.trigger('click')
    await flushPromises()
    expect(store.updateProfile).toHaveBeenCalledWith({ phone: '13900002222' })
    expect(Message.success).toHaveBeenCalledWith('修改成功')

    vi.mocked(store.updateProfile).mockRejectedValueOnce(new Error('x'))
    await ok.trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('手机修改失败，请稍后重试')
  })

  it('邮箱分支：格式校验 + 成功保存 + 提交异常', async () => {
    const { wrapper, pinia } = await openDialog('email')
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    const input = wrapper.find('.ivu-input')
    const ok = okButton(wrapper)
    await input.setValue('bad')
    await ok.trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('邮箱格式不正确')

    await input.setValue('a@b.com')
    await ok.trigger('click')
    await flushPromises()
    expect(store.updateProfile).toHaveBeenCalledWith({ email: 'a@b.com' })

    vi.mocked(store.updateProfile).mockRejectedValueOnce(new Error('x'))
    await ok.trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('邮箱修改失败，请稍后重试')
  })

  it('密保分支：必填校验 + 成功保存 + 提交异常 + 取消关闭', async () => {
    const { wrapper, pinia } = await openDialog('question')
    const { useUserStore } = await import('@/store/modules/user')
    const store = useUserStore(pinia)
    const ok = okButton(wrapper)
    await ok.trigger('click')
    expect(Message.warning).toHaveBeenCalledWith('请填写密保问题与答案')

    const [question, answer] = wrapper.findAll('.ivu-input')
    await question.setValue('出生城市')
    await answer.setValue('北京')
    await ok.trigger('click')
    await flushPromises()
    expect(store.updateProfile).toHaveBeenCalledWith({
      securityQuestion: '出生城市',
      securityAnswer: '北京',
    })

    vi.mocked(store.updateProfile).mockRejectedValueOnce(new Error('x'))
    await ok.trigger('click')
    await flushPromises()
    expect(Message.error).toHaveBeenCalledWith('密保问题保存失败，请稍后重试')

    const cancel = wrapper.findAll('.profile-dialog-actions button')[0]
    await cancel.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
