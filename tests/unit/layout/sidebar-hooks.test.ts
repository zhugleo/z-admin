/**
 * 布局 hooks：导航中枢 useNav 与布局模式 useLayout。
 * 组件只消费 hook 结果，逻辑分支集中在这里，故直接用宿主组件调用 hook 后断言。
 */
import { defineComponent, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'
import { useNav } from '@/layout/hooks/useNav'
import { useLayout } from '@/layout/hooks/useLayout'
import { useDataThemeChange } from '@/layout/hooks/useDataThemeChange'
import { useAppStore } from '@/store/modules/app'
import { useSettingsStore } from '@/store/modules/settings'
import { useThemeStore } from '@/store/modules/theme'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'
import type { RouteVO } from '@/types/api'
import type { PermissionRouteMeta } from '@/types/permission'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: { template: '<div />' }, meta: { title: '首页' } },
  {
    path: '/active',
    name: 'Active',
    component: { template: '<div />' },
    meta: { title: '激活', activePath: '/real' },
  },
  {
    path: '/empty',
    name: 'Empty',
    component: { template: '<div />' },
    meta: { title: '空', activePath: '' },
  },
  { path: '/login', name: 'Login', component: { template: '<div />' }, meta: { title: '登录' } },
]

const menus: RouteVO[] = [
  {
    path: '/system',
    name: 'System',
    meta: { title: '系统管理' },
    children: [
      {
        path: '/system/user',
        name: 'SystemUser',
        meta: { title: '用户管理' },
        children: [
          { path: '/system/user/detail', name: 'UserDetail', meta: { title: '用户详情' } },
        ],
      },
      { path: '/system/role', name: 'SystemRole', meta: { title: '角色管理' } },
    ],
  },
]

const NavHost = defineComponent({
  name: 'NavHost',
  setup() {
    return { nav: useNav() }
  },
  render: () => null,
})

const LayoutHost = defineComponent({
  name: 'LayoutHost',
  setup() {
    return { layout: useLayout() }
  },
  render: () => null,
})

const ThemeHost = defineComponent({
  name: 'ThemeHost',
  setup() {
    return { theme: useDataThemeChange() }
  },
  render: () => null,
})

const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

async function mountNav(options: { stubActions?: boolean; title?: string } = {}) {
  const { wrapper, router, pinia } = await mountWithPlugins(NavHost, {
    routes,
    stubActions: options.stubActions ?? true,
    initialState: {
      permission: { wholeMenus: menus },
      settings: { title: options.title ?? 'Z' },
      theme: { layout: 'vertical' },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      user: { nickname: '小明', username: 'admin', avatar: '/a.png' },
    },
  })
  const nav = (wrapper.vm as unknown as { nav: ReturnType<typeof useNav> }).nav
  return { wrapper, router, pinia, nav }
}

async function mountLayout(options: { layout?: string; device?: string } = {}) {
  const { wrapper, pinia } = await mountWithPlugins(LayoutHost, {
    stubActions: false,
    initialState: {
      theme: { layout: options.layout ?? 'vertical' },
      app: {
        device: options.device ?? 'desktop',
        sidebar: { opened: true, isClickCollapse: false },
      },
    },
  })
  const layout = (wrapper.vm as unknown as { layout: ReturnType<typeof useLayout> }).layout
  return { wrapper, pinia, layout }
}

describe('layout / useNav 导航中枢', () => {
  it('changeTitle 按系统标题拼接，空标题只保留页面标题', async () => {
    const { nav, pinia } = await mountNav({ stubActions: false, title: 'Z' })
    const settings = useSettingsStore(pinia)

    nav.changeTitle({ title: '首页' })
    expect(document.title).toBe('首页 | Z')

    settings.changeSetting('title', '')
    nav.changeTitle({ title: '首页' })
    expect(document.title).toBe('首页')

    // 页面没有 meta.title 时保留系统标题位
    settings.changeSetting('title', 'Z')
    nav.changeTitle({})
    expect(document.title).toBe('| Z')

    // 无 meta 时直接返回，不覆盖已有标题
    document.title = '保持原样'
    nav.changeTitle(null as unknown as PermissionRouteMeta)
    expect(document.title).toBe('保持原样')
  })

  it('toggleSideBar 同时切换展开态并标记为手动折叠', async () => {
    const { nav, pinia } = await mountNav({ stubActions: false })
    const appStore = useAppStore(pinia)

    expect(nav.isCollapse.value).toBe(false)
    nav.toggleSideBar()

    expect(appStore.sidebar.opened).toBe(false)
    expect(appStore.sidebar.isClickCollapse).toBe(true)
    expect(nav.isCollapse.value).toBe(true)
  })

  it('logout 重置用户并跳转登录页', async () => {
    const { nav, router, pinia } = await mountNav()
    const userStore = useUserStore(pinia)

    nav.logout()
    await flush()

    expect(userStore.reset).toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('defaultActive 优先 meta.activePath，空白时回退当前路径', async () => {
    const { nav, router } = await mountNav()

    await router.push('/active')
    expect(nav.defaultActive.value).toBe('/real')

    await router.push('/empty')
    expect(nav.defaultActive.value).toBe('/empty')

    await router.push('/')
    expect(nav.defaultActive.value).toBe('/')
  })

  it('getParentPaths 返回祖先链，未命中返回空数组', async () => {
    const { nav } = await mountNav()

    expect(nav.getParentPaths('/system/user/detail')).toEqual(['/system', '/system/user'])
    expect(nav.getParentPaths('/system/role')).toEqual(['/system'])
    expect(nav.getParentPaths('/not-exist')).toEqual([])
  })

  it('getTopPath 与 getMenuAncestors 按渲染结构解析一级和祖先链', async () => {
    const { nav } = await mountNav()

    expect(nav.getTopPath('/system/user/detail')).toBe('/system')
    expect(nav.getTopPath('/not-exist')).toBe('')
    expect(nav.getTopMenuPath('/system/user/detail')).toBe('/system')
    expect(
      nav.getTopMenuPath('/welcome', [
        {
          path: '/',
          name: 'Home',
          meta: { title: '首页' },
          children: [{ path: '/welcome', name: 'Welcome', meta: { title: '首页' } }],
        },
      ]),
    ).toBe('/welcome')
    expect(nav.getTopMenuPath('/not-exist')).toBe('')
    expect(
      nav.getTopMenuPath('/about', [{ path: '/about', name: 'About', meta: { title: '关于' } }]),
    ).toBe('/about')
    expect(
      nav.getTopMenuPath('/about/intro', [
        {
          path: '/about',
          name: 'About',
          meta: { title: '关于', showParent: true },
          children: [{ path: 'intro', name: 'Intro', meta: { title: '介绍' } }],
        },
      ]),
    ).toBe('/about')
    // /system/user 只有一个子项，SidebarItem 会折叠成叶子，不产生 /system/user 这层 Submenu
    expect(nav.getMenuAncestors('/system/user/detail')).toEqual(['/system'])
    expect(nav.getMenuAncestors('/system/role')).toEqual(['/system'])
    expect(nav.getMenuAncestors('/not-exist')).toEqual([])

    const nestedMenus: RouteVO[] = [
      {
        path: '/system',
        name: 'System',
        meta: { title: '系统管理' },
        children: [
          {
            path: '/system/user',
            name: 'User',
            meta: { title: '用户管理' },
            children: [
              { path: '/system/user/list', name: 'List', meta: { title: '列表' } },
              { path: '/system/user/detail', name: 'Detail', meta: { title: '详情' } },
            ],
          },
        ],
      },
    ]
    expect(nav.getMenuAncestors('/system/user/detail', nestedMenus)).toEqual(['/system/user'])

    // 单子项父级在 SidebarItem 里折叠成叶子，不产生需要展开的 Submenu
    const singleChild: RouteVO[] = [
      {
        path: '/about',
        name: 'About',
        meta: { title: '关于' },
        children: [{ path: 'intro', name: 'Intro', meta: { title: '介绍' } }],
      },
    ]
    expect(nav.getMenuAncestors('/about/intro', singleChild)).toEqual([])
    expect(nav.getTopPath('/about/intro', singleChild)).toBe('/about')
  })

  it('findRouteByPath 递归查找，未命中返回 undefined', async () => {
    const { nav } = await mountNav()

    expect(nav.findRouteByPath('/system')?.meta.title).toBe('系统管理')
    expect(nav.findRouteByPath('/system/user/detail')?.meta.title).toBe('用户详情')
    expect(nav.findRouteByPath('/not-exist')).toBeUndefined()
  })

  it('username 昵称优先，缺省回退登录名；头像与菜单项样式可读', async () => {
    const nick = await mountNav()
    expect(nick.nav.username.value).toBe('小明')
    expect(nick.nav.userAvatar.value).toBe('/a.png')
    expect(nick.nav.menuItemStyle.value).toEqual({
      display: 'flex',
      alignItems: 'center',
      overflow: 'hidden',
      width: '100%',
    })

    const fallback = await mountWithPlugins(NavHost, {
      routes,
      initialState: { user: { nickname: '', username: 'admin' } },
    })
    const nav = (fallback.wrapper.vm as unknown as { nav: ReturnType<typeof useNav> }).nav
    expect(nav.username.value).toBe('admin')
  })
})

describe('layout / useLayout 布局模式', () => {
  it('按 theme.layout 派生模式与竖向侧栏可见性', async () => {
    const { layout, pinia } = await mountLayout({ layout: 'vertical' })
    const themeStore = useThemeStore(pinia)
    const appStore = useAppStore(pinia)

    expect(layout.layoutMode.value).toBe('vertical')
    expect(layout.isMix.value).toBe(false)
    expect(layout.isHorizontal.value).toBe(false)
    expect(layout.showVerticalSidebar.value).toBe(true)

    themeStore.setLayout('mix')
    await nextTick()
    expect(layout.isMix.value).toBe(true)
    expect(layout.showVerticalSidebar.value).toBe(false)

    themeStore.setLayout('horizontal')
    await nextTick()
    expect(layout.isHorizontal.value).toBe(true)

    themeStore.setLayout('vertical')
    appStore.setDevice('mobile')
    await nextTick()
    expect(layout.showVerticalSidebar.value).toBe(false)
  })

  it('窄屏（<=768）切移动端并收起侧栏', async () => {
    const { layout, pinia } = await mountLayout()
    const appStore = useAppStore(pinia)

    layout.handleResize(600)

    expect(appStore.device).toBe('mobile')
    expect(appStore.sidebar.opened).toBe(false)
    expect(appStore.viewportSize).toEqual({ width: 600, height: window.innerHeight })

    layout.handleResize(768)
    expect(appStore.device).toBe('mobile')
  })

  it('宽屏恢复桌面端，990px 为自动展开分界，手动折叠不被覆盖', async () => {
    const { layout, pinia } = await mountLayout()
    const appStore = useAppStore(pinia)

    layout.handleResize(1200)
    expect(appStore.device).toBe('desktop')
    expect(appStore.sidebar.opened).toBe(true)

    layout.handleResize(900)
    expect(appStore.sidebar.opened).toBe(false)

    // 用户手动折叠后，拉宽窗口不再自动展开
    appStore.setClickCollapse(true)
    appStore.setSidebarOpened(false)
    layout.handleResize(1200)
    expect(appStore.sidebar.opened).toBe(false)
    expect(appStore.viewportSize.width).toBe(1200)
  })
})

describe('layout / useDataThemeChange 暗色镜像', () => {
  it('dataTheme setter 同步主题 store 的暗色标记', async () => {
    const { wrapper, pinia } = await mountWithPlugins(ThemeHost, { stubActions: false })
    const themeStore = useThemeStore(pinia)
    const hook = (wrapper.vm as unknown as { theme: ReturnType<typeof useDataThemeChange> }).theme

    hook.dataTheme.value = true
    expect(hook.dataTheme.value).toBe(true)
    expect(themeStore.darkMode).toBe(true)
    expect(themeStore.mode).toBe('dark')

    hook.dataTheme.value = false
    expect(themeStore.darkMode).toBe(false)
    expect(themeStore.mode).toBe('light')
  })
})
