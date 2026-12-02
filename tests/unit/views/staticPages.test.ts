/**
 * 静态页面：首页快捷入口跳转与问候语回退、关于页阶段/技术栈渲染、
 * 403/404/500 错误页文案与「返回上一页 / 回首页」行为。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import WelcomePage from '@/views/welcome/index.vue'
import AboutPage from '@/views/about/index.vue'
import ErrorPage from '@/views/error/components/ErrorPage.vue'
import Page403 from '@/views/error/403.vue'
import Page404 from '@/views/error/404.vue'
import Page500 from '@/views/error/500.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** 路由占位组件：只用于让 push 命中已注册路径 */
const RouteStub = defineComponent({
  name: 'RouteStub',
  render: () => h('div', 'route-stub'),
})

const WELCOME_ROUTES: RouteRecordRaw[] = [
  { path: '/welcome', component: RouteStub },
  { path: '/system/user', component: RouteStub },
  { path: '/demo/pro-table', component: RouteStub },
  { path: '/demo/pro-form', component: RouteStub },
  { path: '/permission', component: RouteStub },
  // 兜底路由：初始 '/' 未匹配时避免 vue-router 告警
  { path: '/:pathMatch(.*)*', component: RouteStub },
]

describe('views / 首页', () => {
  it('问候语优先昵称，其次账号，都为空时回退「访客」', async () => {
    const withNickname = await mountWithPlugins(WelcomePage, {
      routes: WELCOME_ROUTES,
      initialState: { user: { nickname: '管理员', username: 'admin' } },
    })
    expect(withNickname.wrapper.text()).toContain('你好，管理员')
    withNickname.wrapper.unmount()

    const withUsername = await mountWithPlugins(WelcomePage, {
      routes: WELCOME_ROUTES,
      initialState: { user: { nickname: '', username: 'admin' } },
    })
    expect(withUsername.wrapper.text()).toContain('你好，admin')
    withUsername.wrapper.unmount()

    const guest = await mountWithPlugins(WelcomePage, {
      routes: WELCOME_ROUTES,
      initialState: { user: { nickname: '', username: '' } },
    })
    expect(guest.wrapper.text()).toContain('你好，访客')
  })

  it('快捷入口渲染四个按钮，点击后跳转到对应路由', async () => {
    const { wrapper, router } = await mountWithPlugins(WelcomePage, {
      routes: WELCOME_ROUTES,
      initialState: { user: { nickname: '管理员' } },
    })

    const labels = ['用户管理', '表格示例', '表单示例', '权限示例']
    const paths = ['/system/user', '/demo/pro-table', '/demo/pro-form', '/permission']
    for (const [index, label] of labels.entries()) {
      const button = wrapper.findAll('button').find(item => item.text() === label)
      expect(button).toBeDefined()
      await button!.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(paths[index])
    }
  })

  it('展示框架概览卡片与 Mock 环境标记', async () => {
    const { wrapper } = await mountWithPlugins(WelcomePage, { routes: WELCOME_ROUTES })
    expect(wrapper.text()).toContain('Mock 环境运行中')
    expect(wrapper.findAll('.ivu-card').length).toBeGreaterThanOrEqual(6)
  })
})

describe('views / 关于页', () => {
  it('阶段进度按 done 渲染「✓ / （未开始）」，技术栈全部展示', async () => {
    const { wrapper } = await mountWithPlugins(AboutPage)
    const text = wrapper.text()

    expect(text).toContain('P1 地基 ✓')
    expect(text).toContain('P3 组件 ✓')
    expect(text).toContain('P4 质量（未开始）')
    expect(text).toContain('P5 试点（未开始）')

    for (const item of ['Vue 3', 'Vite', 'Pinia（setup store）', 'Vitest', 'VitePress']) {
      expect(text).toContain(item)
    }
    // 技术栈 10 项各一个 Tag
    const stackCard = wrapper.findAll('.ivu-card')[2]
    expect(stackCard.findAll('.ivu-tag')).toHaveLength(10)
  })
})

describe('views / 错误页', () => {
  const cases = [
    { name: '403', component: Page403, code: '403', title: '没有访问权限' },
    { name: '404', component: Page404, code: '404', title: '页面不存在' },
    { name: '500', component: Page500, code: '500', title: '服务器出错了' },
  ]

  it.each(cases)(
    '$name 页渲染状态码与标题，并复用 ErrorPage 骨架',
    async ({ component, code, title }) => {
      const { wrapper } = await mountWithPlugins(component)
      expect(wrapper.findComponent(ErrorPage).exists()).toBe(true)
      expect(wrapper.find('.error-code').text()).toBe(code)
      expect(wrapper.text()).toContain(title)
      expect(wrapper.text()).toContain('返回上一页')
      expect(wrapper.text()).toContain('回首页')
    },
  )

  it('返回上一页调用 router.back，回首页 replace 到 /welcome', async () => {
    const { wrapper, router } = await mountWithPlugins(Page404)
    const back = vi.spyOn(router, 'back').mockImplementation(() => undefined)
    const replace = vi.spyOn(router, 'replace').mockResolvedValue(undefined)

    const buttons = wrapper.findAll('button')
    await buttons.find(item => item.text() === '返回上一页')!.trigger('click')
    expect(back).toHaveBeenCalledTimes(1)

    await buttons.find(item => item.text() === '回首页')!.trigger('click')
    expect(replace).toHaveBeenCalledWith('/welcome')
  })
})
