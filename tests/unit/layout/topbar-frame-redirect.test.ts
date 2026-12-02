/**
 * 顶栏外围容器：
 * - lay-frame：meta.frameSrc 渲染 iframe，加载完成/未配置两种提示；
 * - lay-content：router-view + KeepAlive，frameSrc 路由切到外链容器；
 * - lay-navbar：面包屑、折叠按钮、文档标题、设置入口与移动端用户名收起；
 * - lay-panel：设置按钮打开抽屉；
 * - 两个 redirect 中转页：params 拼接、query 透传与失败回首页。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Component } from 'vue'
import type { RouteRecordRaw, Router } from 'vue-router'
import LayFrame from '@/layout/components/lay-frame/index.vue'
import LayContent from '@/layout/components/lay-content/index.vue'
import LayNavbar from '@/layout/components/lay-navbar/index.vue'
import LayPanel from '@/layout/components/lay-panel/index.vue'
import LayoutRedirect from '@/layout/redirect.vue'
import ViewRedirect from '@/views/layout/redirect.vue'
import { useSettingEvent } from '@/layout/components/lay-navbar/event'
import { useAppStore } from '@/store/modules/app'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** Transition 用透传替身，避免离场动画推迟 DOM 断言 */
const TransitionStub = defineComponent({
  name: 'Transition',
  setup:
    (_, { slots }) =>
    () =>
      slots.default?.(),
})

const stubOf = (name: string, className: string) =>
  defineComponent({ name, render: () => h('span', { class: className }) })

const UserMenuStub = defineComponent({
  name: 'UserMenu',
  props: { showName: { type: Boolean, default: true } },
  render() {
    return h('span', {
      class: 'user-menu-stub',
      'data-show-name': String(this.showName),
    })
  },
})

const baseStubs = {
  LaySearch: stubOf('LaySearch', 'lay-search-stub'),
  LayNotice: stubOf('LayNotice', 'lay-notice-stub'),
  SidebarFullScreen: stubOf('SidebarFullScreen', 'fullscreen-stub'),
  SettingButton: stubOf('SettingButton', 'setting-stub'),
  UserMenu: UserMenuStub,
}

describe('layout / 外链容器 lay-frame', () => {
  const routes: RouteRecordRaw[] = [
    { path: '/', name: 'Home', component: { template: '<div />' } },
    {
      path: '/frame',
      name: 'Frame',
      component: { template: '<div />' },
      meta: { frameSrc: 'https://example.com/report' },
    },
    {
      path: '/bad-frame',
      name: 'BadFrame',
      component: { template: '<div />' },
      // frameSrc 非字符串：按未配置处理
      meta: { frameSrc: 123 },
    },
  ]

  it('未配置 frameSrc 时展示提示而不渲染 iframe', async () => {
    const { wrapper } = await mountWithPlugins(LayFrame, { routes })
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.find('.lay-frame-tip').text()).toBe('未配置外链地址（meta.frameSrc）')
  })

  it('frameSrc 变化时先显示加载中，iframe load 后隐藏提示', async () => {
    const { wrapper, router } = await mountWithPlugins(LayFrame, { routes })

    await router.push('/frame')
    await nextTick()
    const iframe = wrapper.find('iframe')
    expect(iframe.exists()).toBe(true)
    expect(iframe.attributes('src')).toBe('https://example.com/report')
    expect(iframe.attributes('frameborder')).toBe('0')
    expect(wrapper.find('.lay-frame-tip').text()).toBe('加载中…')

    await iframe.trigger('load')
    expect(wrapper.find('.lay-frame-tip').exists()).toBe(false)
  })

  it('frameSrc 不是字符串时回退为未配置提示', async () => {
    const { wrapper, router } = await mountWithPlugins(LayFrame, { routes })

    await router.push('/frame')
    await nextTick()
    expect(wrapper.find('iframe').exists()).toBe(true)

    await router.push('/bad-frame')
    await nextTick()
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.find('.lay-frame-tip').text()).toBe('未配置外链地址（meta.frameSrc）')
  })
})

describe('layout / 内容出口 lay-content', () => {
  const PageA = defineComponent({
    name: 'PageA',
    render: () => h('div', { class: 'page-a' }, '页面A'),
  })

  const routes: RouteRecordRaw[] = [
    { path: '/', name: 'Home', component: { template: '<div />' } },
    { path: '/page', name: 'PageA', component: PageA, meta: { title: '页面A' } },
    {
      path: '/frame',
      name: 'Frame',
      component: { template: '<div />' },
      meta: { frameSrc: 'https://example.com/embed' },
    },
  ]

  it('普通路由渲染页面组件，frameSrc 路由切换为 iframe 容器', async () => {
    const { wrapper, router } = await mountWithPlugins(LayContent, {
      routes,
      stubs: { Transition: TransitionStub },
      initialState: { permission: { cachePageList: ['PageA'] } },
    })

    await router.push('/page')
    await flushPromises()
    expect(wrapper.find('.page-a').text()).toBe('页面A')
    expect(wrapper.find('iframe').exists()).toBe(false)

    await router.push('/frame')
    await flushPromises()
    expect(wrapper.find('.page-a').exists()).toBe(false)
    expect(wrapper.find('iframe').attributes('src')).toBe('https://example.com/embed')
  })
})

describe('layout / 顶栏 lay-navbar', () => {
  const routes: RouteRecordRaw[] = [
    { path: '/', name: 'Home', component: { template: '<div />' } },
    {
      path: '/system',
      name: 'System',
      component: { template: '<router-view />' },
      meta: { title: '系统管理' },
      children: [
        {
          path: 'user',
          name: 'SystemUser',
          component: { template: '<div />' },
          meta: { title: '用户管理' },
        },
      ],
    },
  ]

  async function mountNavbar(layout = 'vertical', device = 'desktop') {
    const { wrapper, router, pinia } = await mountWithPlugins(LayNavbar, {
      routes,
      stubs: baseStubs,
      initialState: {
        theme: { layout },
        app: { device, sidebar: { opened: true, isClickCollapse: false } },
        settings: { title: 'z-admin' },
      },
    })
    return { wrapper, router, pinia }
  }

  it('面包屑按 matched 链渲染标题与分隔符，并同步文档标题', async () => {
    const { wrapper, router } = await mountNavbar()
    await router.push('/system/user')
    await flushPromises()

    const crumbs = wrapper.findAll('.lay-breadcrumb__item').map(el => el.text())
    expect(crumbs).toEqual(['系统管理', '用户管理'])
    expect(wrapper.findAll('.lay-breadcrumb__sep')).toHaveLength(1)
    expect(document.title).toBe('用户管理 | z-admin')
  })

  it('vertical 模式渲染折叠按钮，点击后触发侧栏折叠', async () => {
    const { wrapper, pinia } = await mountNavbar()
    const appStore = useAppStore(pinia)
    const collapse = wrapper.find('.collapse-btn')
    expect(collapse.exists()).toBe(true)

    await collapse.trigger('click')
    expect(appStore.toggleSidebar).toHaveBeenCalledTimes(1)
    expect(appStore.setClickCollapse).toHaveBeenCalledWith(true)
  })

  it('mix 模式不渲染折叠按钮', async () => {
    const { wrapper } = await mountNavbar('mix')
    expect(wrapper.find('.collapse-btn').exists()).toBe(false)
  })

  it('桌面端展示用户名，移动端收起', async () => {
    const desktop = await mountNavbar('vertical', 'desktop')
    expect(desktop.wrapper.find('.user-menu-stub').attributes('data-show-name')).toBe('true')

    const mobile = await mountNavbar('vertical', 'mobile')
    expect(mobile.wrapper.find('.user-menu-stub').attributes('data-show-name')).toBe('false')
  })
})

describe('layout / 右侧聚合面板 lay-panel', () => {
  it('点击设置按钮打开设置抽屉', async () => {
    const events = useSettingEvent()
    events.closeSetting()
    const { wrapper } = await mountWithPlugins(LayPanel, {
      stubs: { LaySearch: baseStubs.LaySearch, SidebarFullScreen: baseStubs.SidebarFullScreen },
    })

    expect(wrapper.find('.lay-search-stub').exists()).toBe(true)
    expect(wrapper.find('.fullscreen-stub').exists()).toBe(true)
    expect(wrapper.find('.lay-panel__btn').text()).toBe('设置')

    await wrapper.find('.lay-panel__btn').trigger('click')
    expect(events.settingOpen.value).toBe(true)
    events.closeSetting()
  })
})

describe('layout / 重定向中转页', () => {
  const routes: RouteRecordRaw[] = [
    { path: '/', name: 'Home', component: { template: '<div />' } },
    { path: '/a', name: 'A', component: { template: '<div />' } },
    { path: '/a/b', name: 'AB', component: { template: '<div />' } },
    { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
    { path: '/redirect/:path(.*)', name: 'Redirect', component: LayoutRedirect },
    { path: '/multi/:path(.*)*', name: 'Multi', component: LayoutRedirect },
  ]

  /**
   * 先完成导航再渲染中转页，保证 onMounted 能读到目标 params。
   * beforeMount 用于在组件挂载前对 router 打桩（模拟 replace 失败）。
   */
  async function mountAt(
    page: Component,
    target: string,
    options: { routes?: RouteRecordRaw[]; beforeMount?: (router: Router) => void } = {},
  ) {
    const ready = ref(false)
    const Host = defineComponent({
      setup: () => () => (ready.value ? h(page) : null),
    })
    const result = await mountWithPlugins(Host, { routes: options.routes ?? routes })
    await result.router.push(target)
    await flushPromises()
    options.beforeMount?.(result.router)
    ready.value = true
    await flushPromises()
    return result
  }

  it('layout/redirect：带前导斜杠与 query 的参数替换到目标路径', async () => {
    const { router } = await mountAt(LayoutRedirect, '/redirect/a/b?from=menu')
    expect(router.currentRoute.value.path).toBe('/a/b')
    expect(router.currentRoute.value.query).toEqual({ from: 'menu' })
  })

  it('layout/redirect：可重复参数数组拼成路径，缺参数回首页', async () => {
    const multi = await mountAt(LayoutRedirect, '/multi/a/b')
    expect(multi.router.currentRoute.value.path).toBe('/a/b')

    const plainRoutes: RouteRecordRaw[] = [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/plain', name: 'Plain', component: LayoutRedirect },
    ]
    const plain = await mountAt(LayoutRedirect, '/plain', { routes: plainRoutes })
    expect(plain.router.currentRoute.value.path).toBe('/')
  })

  it('views/layout/redirect：刷新中转补齐前导斜杠并保留 query', async () => {
    const routesWithView: RouteRecordRaw[] = [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/a/b', name: 'AB', component: { template: '<div />' } },
      { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
      { path: '/redirect/:path(.*)', name: 'Redirect', component: ViewRedirect },
      { path: '/multi/:path(.*)*', name: 'Multi', component: ViewRedirect },
    ]
    const { router } = await mountAt(ViewRedirect, '/redirect/system/user?tab=1', {
      routes: routesWithView,
    })
    expect(router.currentRoute.value.path).toBe('/system/user')
    expect(router.currentRoute.value.query).toEqual({ tab: '1' })

    const multi = await mountAt(ViewRedirect, '/multi/a/b', { routes: routesWithView })
    expect(multi.router.currentRoute.value.path).toBe('/a/b')
  })

  it('views/layout/redirect：无 path 参数时回首页', async () => {
    const routesWithView: RouteRecordRaw[] = [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/plain', name: 'Plain', component: ViewRedirect },
    ]
    const { router } = await mountAt(ViewRedirect, '/plain', { routes: routesWithView })
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('views/layout/redirect：replace 失败时兜底回首页', async () => {
    const routesWithView: RouteRecordRaw[] = [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
      { path: '/redirect/:path(.*)', name: 'Redirect', component: ViewRedirect },
    ]
    const { router } = await mountAt(ViewRedirect, '/redirect/system/user', {
      routes: routesWithView,
      beforeMount: r => {
        vi.spyOn(r, 'replace').mockRejectedValueOnce(new Error('navigation aborted'))
      },
    })
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('中转页模板给出跳转提示', async () => {
    const routesWithView: RouteRecordRaw[] = [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/plain', name: 'Plain', component: ViewRedirect },
    ]
    const ready = ref(false)
    const Host = defineComponent({ setup: () => () => (ready.value ? h(ViewRedirect) : null) })
    const { wrapper } = await mountWithPlugins(Host, { routes: routesWithView })
    ready.value = true
    await nextTick()
    expect(wrapper.text()).toContain('正在跳转…')
  })
})
