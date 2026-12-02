/**
 * 根组件 App：setup 阶段初始化主题，模板仅承载 RouterView。
 */
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import App from '@/App.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const { initThemeMock, initSettingsMock } = vi.hoisted(() => ({
  initThemeMock: vi.fn(),
  initSettingsMock: vi.fn(),
}))

// 隔离主题/设置 hook 的 DOM/store 副作用，只验证 App 在 setup 统一初始化两者
vi.mock('@/layout/hooks/useDataThemeChange', () => ({
  useDataThemeChange: () => ({ initTheme: initThemeMock }),
}))
vi.mock('@/layout/hooks/useSettings', () => ({
  useSettings: () => ({ initSettings: initSettingsMock }),
}))

const WelcomeStub = defineComponent({
  name: 'WelcomeStub',
  render: () => h('div', { class: 'welcome-stub' }, '首页内容'),
})

const AboutStub = defineComponent({
  name: 'AboutStub',
  render: () => h('div', { class: 'about-stub' }, '关于内容'),
})

beforeEach(() => {
  initThemeMock.mockClear()
  initSettingsMock.mockClear()
})

const AppRoutes = [
  { path: '/welcome', component: WelcomeStub },
  { path: '/about', component: AboutStub },
  // 兜底路由：初始 '/' 未匹配时避免 vue-router 告警
  { path: '/:pathMatch(.*)*', component: WelcomeStub },
]

describe('App 根组件', () => {
  it('挂载即初始化主题与设置（早于任何路由组件渲染）', async () => {
    await mountWithPlugins(App, { routes: AppRoutes })
    expect(initThemeMock).toHaveBeenCalledTimes(1)
    expect(initSettingsMock).toHaveBeenCalledTimes(1)
  })

  it('RouterView 渲染当前路由组件，路由切换后内容随之更新', async () => {
    const { wrapper, router } = await mountWithPlugins(App, { routes: AppRoutes })

    await router.push('/welcome')
    await flushPromises()
    expect(wrapper.find('.welcome-stub').text()).toBe('首页内容')

    await router.push('/about')
    await flushPromises()
    expect(wrapper.find('.about-stub').text()).toBe('关于内容')
    expect(wrapper.find('.welcome-stub').exists()).toBe(false)
  })
})
