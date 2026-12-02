/**
 * 登录页补充分支：系统标题为空时的兜底标题、第三方登录与注册入口的占位提示、
 * 以及表单校验返回 undefined 时按「通过」处理的兜底逻辑。
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { Message } from 'view-ui-plus'
import Login from '@/views/login/index.vue'
import { getUserInfo, login } from '@/api/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@/api/user', () => ({ login: vi.fn(), getUserInfo: vi.fn() }))

const mockedLogin = vi.mocked(login)
const mockedGetUserInfo = vi.mocked(getUserInfo)

/** 表单桩：validate 返回 undefined，触发页面里 `(await validate()) ?? true` 的兜底 */
const FormStub = defineComponent({
  name: 'LoginFormStub',
  setup(_props, { slots, expose }) {
    expose({ validate: () => Promise.resolve(undefined) })
    return () => h('form', { class: 'form-stub' }, slots.default?.())
  },
})

const FormItemStub = defineComponent({
  name: 'LoginFormItemStub',
  setup(_props, { slots }) {
    return () => h('div', { class: 'form-item-stub' }, slots.default?.())
  },
})

describe('views / 登录页补充分支', () => {
  it('settings.title 为空时标题回退到 z-admin', async () => {
    const { wrapper } = await mountWithPlugins(Login, { initialState: { settings: { title: '' } } })
    await flushPromises()

    expect(wrapper.find('.login-header__title').text()).toBe('z-admin')
  })

  it('钉钉 / 微博 / 注册入口给出未接入提示', async () => {
    const info = vi.spyOn(Message, 'info').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(Login)
    await flushPromises()

    await wrapper.get('[aria-label="钉钉登录"]').trigger('click')
    expect(info).toHaveBeenCalledWith('钉钉登录暂未接入')

    await wrapper.get('[aria-label="微博登录"]').trigger('click')
    expect(info).toHaveBeenCalledWith('微博登录暂未接入')

    const register = wrapper.findAll('button').find(button => button.text().includes('注册账户'))
    expect(register).toBeTruthy()
    await register!.trigger('click')
    expect(info).toHaveBeenCalledWith('注册暂未接入')

    info.mockRestore()
  })

  it('校验返回 undefined 视为通过，继续调用登录', async () => {
    mockedLogin.mockResolvedValueOnce({
      data: { accessToken: 'token', refreshToken: 'refresh' },
    } as never)
    mockedGetUserInfo.mockResolvedValueOnce({
      data: { username: 'admin', nickname: '管理员', roles: [], permissions: [] },
    } as never)

    const { wrapper } = await mountWithPlugins(Login, {
      stubs: { Form: FormStub, FormItem: FormItemStub },
    })
    await flushPromises()

    await wrapper.get('.login-submit').trigger('click')
    await flushPromises()

    expect(mockedLogin).toHaveBeenCalled()
  })
})
