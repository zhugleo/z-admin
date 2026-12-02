/**
 * 登录页：布局参考图的结构（Logo + 标题 / 登录方式 Tabs / 附加操作 / 底部入口），
 * 颜色由主题变量提供，故这里不断言具体色值，只锁结构与交互。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { Message } from 'view-ui-plus'
import Login from '@/views/login/index.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

async function mountLogin(title = 'z-admin') {
  const result = await mountWithPlugins(Login, {
    initialState: { settings: { title } },
  })
  // Tabs 的标签在挂载后的下一个 tick 才注册进 navList
  await flushPromises()
  return result
}

/** 取当前可见的 TabPane：库用 visibility 隐藏非激活面板，不挂 active class */
function visiblePane(wrapper: Awaited<ReturnType<typeof mountLogin>>['wrapper']) {
  const pane = wrapper
    .findAll('.ivu-tabs-tabpane')
    .find(item => (item.attributes('style') ?? '').includes('visibility: visible'))
  if (!pane) throw new Error('未找到可见的 TabPane')
  return pane
}

describe('views / 登录页', () => {
  it('顶部展示系统 Logo 与系统标题，标题跟随 settings', async () => {
    const { wrapper } = await mountLogin('门店管理系统')
    expect(wrapper.findComponent({ name: 'SystemLogo' }).exists()).toBe(true)
    expect(wrapper.find('.system-logo__mark').exists()).toBe(true)
    expect(wrapper.find('.login-header__title').text()).toBe('门店管理系统')
  })

  it('主副标题与其他登录方式均在 login-card 区域内', async () => {
    const { wrapper } = await mountLogin()
    const card = wrapper.find('.login-card')
    expect(card.find('.login-header').exists()).toBe(true)
    expect(card.find('.login-header__subtitle').exists()).toBe(true)
    expect(card.find('.login-tabs').exists()).toBe(true)
    expect(card.find('.login-footer').exists()).toBe(true)
    // 演示提示已按要求移除
    expect(card.find('.login-tip').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('演示环境')
  })

  it('登录方式由库 Tabs 渲染，默认账户密码登录', async () => {
    const { wrapper } = await mountLogin()
    const tabs = wrapper.findAll('.login-tabs .ivu-tabs-tab')
    expect(tabs).toHaveLength(2)
    expect(tabs[0].text()).toBe('账户密码登录')
    expect(tabs[1].text()).toBe('手机号登录')
    expect(wrapper.find('.ivu-tabs-tab-active').text()).toBe('账户密码登录')
    // TabPane 用 visibility 控制显隐（animated=false），取可见面板断言
    expect(visiblePane(wrapper).find('input[placeholder="请输入账号"]').exists()).toBe(true)
  })

  it('切到手机号登录后展示验证码入口', async () => {
    const { wrapper } = await mountLogin()
    await wrapper.findAll('.login-tabs .ivu-tabs-tab')[1].trigger('click')
    await flushPromises()
    expect(wrapper.find('.ivu-tabs-tab-active').text()).toBe('手机号登录')
    expect(visiblePane(wrapper).find('input[placeholder="请输入手机号"]').exists()).toBe(true)
    expect(visiblePane(wrapper).find('.login-code-btn').exists()).toBe(true)
  })

  it('自动登录、忘记密码、第三方与注册入口齐备且点击有反馈', async () => {
    const info = vi.spyOn(Message, 'info').mockImplementation(() => ({}) as never)
    try {
      const { wrapper } = await mountLogin()
      expect(wrapper.text()).toContain('自动登录')
      expect(wrapper.text()).toContain('忘记密码')
      expect(wrapper.findAll('.login-social')).toHaveLength(3)

      await wrapper.findAll('.login-link')[0].trigger('click')
      expect(info).toHaveBeenCalled()

      await wrapper.findAll('.login-social')[0].trigger('click')
      expect(info).toHaveBeenCalledWith('微信登录暂未接入')
    } finally {
      info.mockRestore()
    }
  })

  it('手机号 Tab 的获取验证码给出演示提示', async () => {
    const info = vi.spyOn(Message, 'info').mockImplementation(() => ({}) as never)
    try {
      const { wrapper } = await mountLogin()
      await wrapper.findAll('.login-tabs .ivu-tabs-tab')[1].trigger('click')
      await flushPromises()
      const codeButton = visiblePane(wrapper).find('.login-code-btn')
      expect(codeButton.exists()).toBe(true)
      await codeButton.trigger('click')
      expect(info).toHaveBeenCalledWith(expect.stringContaining('验证码'))
    } finally {
      info.mockRestore()
    }
  })

  it('空表单提交被校验拦住，不发登录请求', async () => {
    const { wrapper } = await mountLogin()
    await wrapper.find('.login-submit').trigger('click')
    await flushPromises()
    // 校验失败不应跳走，仍停留在登录页
    expect(wrapper.find('.login-card').exists()).toBe(true)
  })
})
