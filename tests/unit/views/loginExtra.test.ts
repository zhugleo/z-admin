/**
 * 登录页补充用例：记住账号回填、账号密码/手机号登录成功链路、
 * 令牌缺失与请求异常分支、loading 期间防重复提交、取消自动登录清理。
 *
 * 隔离：mock '@/api/user' 的 login / getUserInfo 与 '@/utils/auth' 的 setToken，
 * 断言 store 与持久化调用参数，不触碰真实网络。
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Checkbox, Input, Message } from 'view-ui-plus'
import type { VueWrapper } from '@vue/test-utils'
import LoginPage from '@/views/login/index.vue'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const { loginMock, getUserInfoMock, setTokenMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  getUserInfoMock: vi.fn(),
  setTokenMock: vi.fn(),
}))

vi.mock('@/api/user', async importOriginal => ({
  ...(await importOriginal<typeof import('@/api/user')>()),
  login: loginMock,
  getUserInfo: getUserInfoMock,
}))

vi.mock('@/utils/auth', async importOriginal => ({
  ...(await importOriginal<typeof import('@/utils/auth')>()),
  setToken: setTokenMock,
}))

/** 记住账号的存储 key（与页面常量保持一致） */
const REMEMBER_KEY = 'z-admin-remember-username'

const USER_INFO = {
  avatar: '',
  username: 'admin',
  nickname: '管理员',
  roles: ['admin'],
  permissions: ['*:*:*'],
}

/** 路由占位组件（保持 runtime-only 构建，不用模板字符串） */
const RouteStub = defineComponent({ name: 'RouteStub', render: () => h('div') })

const LOGIN_ROUTES = [
  { path: '/login', component: RouteStub },
  { path: '/welcome', component: RouteStub },
  // 兜底路由：初始 '/' 未匹配时避免 vue-router 告警
  { path: '/:pathMatch(.*)*', component: RouteStub },
]

/** 按 placeholder 取库 Input 组件（同一 placeholder 在两个 Tab 中唯一） */
function inputByPlaceholder(wrapper: VueWrapper, placeholder: string) {
  const input = wrapper
    .findAllComponents(Input)
    .find(item => item.props('placeholder') === placeholder)
  if (!input) throw new Error(`未找到输入框：${placeholder}`)
  return input
}

/** 填入账号密码并提交 */
async function submitPassword(wrapper: VueWrapper, username = 'admin', password = '123456') {
  await inputByPlaceholder(wrapper, '请输入账号').vm.$emit('update:modelValue', username)
  await inputByPlaceholder(wrapper, '请输入密码').vm.$emit('update:modelValue', password)
  await nextTick()
  await wrapper.find('.login-submit').trigger('click')
}

beforeEach(() => {
  localStorage.clear()
  loginMock.mockResolvedValue({
    code: 200,
    message: 'ok',
    data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
  })
  getUserInfoMock.mockResolvedValue({ code: 200, message: 'ok', data: USER_INFO })
  setTokenMock.mockReset()
})

describe('views / 登录页 - 记住账号', () => {
  it('本地存有账号时挂载即回填账号并勾选自动登录', async () => {
    localStorage.setItem(REMEMBER_KEY, 'saved-user')
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })
    await flushPromises()

    expect(inputByPlaceholder(wrapper, '请输入账号').props('modelValue')).toBe('saved-user')
    expect(wrapper.findComponent(Checkbox).props('modelValue')).toBe(true)
  })

  it('无本地账号时输入框为空', async () => {
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })
    await flushPromises()
    expect(inputByPlaceholder(wrapper, '请输入账号').props('modelValue')).toBe('')
  })
})

describe('views / 登录页 - 账号密码登录', () => {
  it('登录成功：写令牌与用户信息、记住账号并跳转首页', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => ({}) as never)
    const { wrapper, router, pinia } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })
    const replace = vi.spyOn(router, 'replace').mockResolvedValue(undefined)
    const userStore = useUserStore(pinia)

    await submitPassword(wrapper, 'admin', '123456')
    await flushPromises()

    expect(loginMock).toHaveBeenCalledWith({ username: 'admin', password: '123456' })
    expect(userStore.setToken).toHaveBeenCalledWith('access-token')
    expect(getUserInfoMock).toHaveBeenCalledTimes(1)
    expect(userStore.setUserInfo).toHaveBeenCalledWith(USER_INFO)
    expect(setTokenMock).toHaveBeenCalledWith(
      expect.objectContaining({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        username: 'admin',
        roles: ['admin'],
        expires: expect.any(Number),
      }),
    )
    expect(localStorage.getItem(REMEMBER_KEY)).toBe('admin')
    expect(success).toHaveBeenCalledWith('欢迎回来，管理员')
    expect(replace).toHaveBeenCalledWith('/welcome')
  })

  it('取消自动登录：成功后清理本地账号', async () => {
    localStorage.setItem(REMEMBER_KEY, 'old-user')
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })
    await flushPromises()

    wrapper.findComponent(Checkbox).vm.$emit('update:modelValue', false)
    await nextTick()
    await submitPassword(wrapper)
    await flushPromises()

    expect(localStorage.getItem(REMEMBER_KEY)).toBeNull()
  })

  it('未返回访问令牌：提示失败且不请求用户信息', async () => {
    loginMock.mockResolvedValue({ code: 200, message: 'ok', data: {} })
    const error = vi.spyOn(Message, 'error').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })

    await submitPassword(wrapper)
    await flushPromises()

    expect(error).toHaveBeenCalledWith('登录失败：未获取到访问令牌')
    expect(getUserInfoMock).not.toHaveBeenCalled()
  })

  it('昵称为空时欢迎语回退为账号', async () => {
    getUserInfoMock.mockResolvedValue({
      code: 200,
      message: 'ok',
      data: { ...USER_INFO, nickname: '' },
    })
    const success = vi.spyOn(Message, 'success').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })

    await submitPassword(wrapper)
    await flushPromises()

    expect(success).toHaveBeenCalledWith('欢迎回来，admin')
  })

  it('登录请求异常：提示稍后重试', async () => {
    loginMock.mockRejectedValue(new Error('网络错误'))
    const error = vi.spyOn(Message, 'error').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })

    await submitPassword(wrapper)
    await flushPromises()

    expect(error).toHaveBeenCalledWith('登录失败，请稍后重试')
    expect(setTokenMock).not.toHaveBeenCalled()
  })

  it('提交中再次点击不会重复发起登录请求', async () => {
    let resolveLogin!: (value: unknown) => void
    loginMock.mockImplementation(() => new Promise(resolve => (resolveLogin = resolve)))
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })

    await submitPassword(wrapper)
    await nextTick()
    await wrapper.find('.login-submit').trigger('click')
    await nextTick()

    expect(loginMock).toHaveBeenCalledTimes(1)

    resolveLogin({
      code: 200,
      message: 'ok',
      data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    })
    await flushPromises()
    expect(getUserInfoMock).toHaveBeenCalledTimes(1)
  })
})

describe('views / 登录页 - 手机号登录', () => {
  it('切换手机号 Tab 后以手机号+验证码作为账号提交', async () => {
    const { wrapper } = await mountWithPlugins(LoginPage, { routes: LOGIN_ROUTES })
    await flushPromises()

    await wrapper.findAll('.login-tabs .ivu-tabs-tab')[1].trigger('click')
    await flushPromises()

    await inputByPlaceholder(wrapper, '请输入手机号').vm.$emit('update:modelValue', '13900001111')
    await inputByPlaceholder(wrapper, '请输入验证码').vm.$emit('update:modelValue', '8888')
    await nextTick()
    await wrapper.find('.login-submit').trigger('click')
    await flushPromises()

    expect(loginMock).toHaveBeenCalledWith({ username: '13900001111', password: '8888' })
    // 手机号登录不写「记住账号」
    expect(localStorage.getItem(REMEMBER_KEY)).toBeNull()
  })
})
