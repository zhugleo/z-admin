/**
 * 侧栏竖向 / 横向 / 混合模式的边角分支：
 * 折叠宽度、移动端抽屉、下拉层定位、折叠文字、Logo 与工具按钮。
 * 已有 navMix.test.ts / navHorizontal.test.ts 覆盖主路径，这里补未覆盖分支。
 */
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'
import { Menu } from 'view-ui-plus'
import NavVertical from '@/layout/components/lay-sidebar/NavVertical.vue'
import NavHorizontal from '@/layout/components/lay-sidebar/NavHorizontal.vue'
import NavMix from '@/layout/components/lay-sidebar/NavMix.vue'
import SidebarLogo from '@/layout/components/lay-sidebar/components/SidebarLogo.vue'
import CollapseButton from '@/layout/components/lay-sidebar/components/CollapseButton.vue'
import SidebarFullScreen from '@/layout/components/lay-sidebar/components/SidebarFullScreen.vue'
import { useSettingsStore } from '@/store/modules/settings'
import { mountWithPlugins } from '../../utils/mountWithPlugins'
import type { RouteVO } from '@/types/api'

/** router.push 在组件里是 fire-and-forget，等一拍再断言路由 */
const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

const pageRoutes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: { template: '<div />' }, meta: { title: '首页' } },
  {
    path: '/welcome',
    name: 'Welcome',
    component: { template: '<div />' },
    meta: { title: '首页' },
  },
  { path: '/other', name: 'Other', component: { template: '<div />' }, meta: { title: '其他' } },
  {
    path: '/guide/start',
    name: 'GuideStart',
    component: { template: '<div />' },
    meta: { title: '开始' },
  },
  { path: '/workbench', name: 'Workbench', component: { template: '<div />' } },
  { path: '/about/intro', name: 'AboutIntro', component: { template: '<div />' } },
  { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
  { path: '/system/role', name: 'SystemRole', component: { template: '<div />' } },
  { path: '/system/user/list', name: 'UserList', component: { template: '<div />' } },
  { path: '/system/user/detail', name: 'UserDetail', component: { template: '<div />' } },
]

/** 竖向菜单：第二个一级的可见子项用相对路径，覆盖 SidebarItem 的路径拼接 */
const verticalMenus: RouteVO[] = [
  {
    path: '/dashboard',
    name: 'Dashboard',
    meta: { title: '仪表盘' },
    children: [
      { path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
      { path: '/workbench', name: 'Workbench', meta: { title: '工作台' } },
    ],
  },
  {
    path: '/about',
    name: 'About',
    meta: { title: '关于' },
    children: [{ path: 'intro', name: 'AboutIntro', meta: { title: '介绍' } }],
  },
]

function mountVertical(settings: Record<string, unknown>, app: Record<string, unknown>) {
  return mountWithPlugins(NavVertical, {
    routes: pageRoutes,
    initialState: {
      permission: { wholeMenus: verticalMenus },
      settings: { showLogo: true, collapseShowText: false, ...settings },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false }, ...app },
    },
  })
}

describe('layout / 竖向侧栏', () => {
  it('桌面展开为 220px，渲染 Logo 与菜单树', async () => {
    const { wrapper } = await mountVertical({}, {})
    const aside = wrapper.find('aside')

    expect(aside.classes()).toContain('sidebar-container')
    expect(aside.classes()).toContain('w-[220px]')
    expect(aside.classes()).not.toContain('is-collapse')
    expect(wrapper.find('.sidebar-logo').exists()).toBe(true)
    expect(wrapper.find('.sidebar-logo__title').text()).toBe('z-admin')
    // 两个一级：仪表盘（多子项 → Submenu）与关于（单子项 → 折叠为 MenuItem）
    expect(wrapper.findAll('.ivu-menu-submenu')).toHaveLength(1)
    expect(wrapper.text()).toContain('介绍')
    // 相对子路径被拼成 /about/intro，菜单项落在正确路径
    expect(wrapper.find('a[href="/about/intro"]').exists()).toBe(true)
  })

  it('折叠且不带文字时为 64px 图标栏', async () => {
    const { wrapper } = await mountVertical(
      { collapseShowText: false },
      { sidebar: { opened: false, isClickCollapse: true } },
    )
    const aside = wrapper.find('aside')

    expect(aside.classes()).toContain('w-16')
    expect(aside.classes()).toContain('is-collapse')
    expect(aside.classes()).not.toContain('is-show-text')
    // Logo 同步进入折叠态，隐藏标题
    expect(wrapper.find('.sidebar-logo').classes()).toContain('is-collapse')
    expect(wrapper.find('.sidebar-logo__title').exists()).toBe(false)
  })

  it('折叠且开启文字时为 76px 并保留菜单标题', async () => {
    const { wrapper } = await mountVertical(
      { collapseShowText: true },
      { sidebar: { opened: false, isClickCollapse: true } },
    )
    const aside = wrapper.find('aside')

    expect(aside.classes()).toContain('w-[76px]')
    expect(aside.classes()).toContain('is-collapse')
    expect(aside.classes()).toContain('is-show-text')
    expect(wrapper.find('.menu-title').exists()).toBe(true)
  })

  it('移动端抽屉展开时贴左，关闭时整体移出视口且不进入折叠态', async () => {
    const opened = await mountVertical({}, { device: 'mobile', sidebar: { opened: true } })
    const openedClass = opened.wrapper.find('aside').classes()
    expect(openedClass).toContain('is-mobile')
    expect(openedClass).toContain('is-open')
    expect(openedClass).toContain('translate-x-0')
    expect(openedClass).toContain('w-[220px]')
    expect(openedClass).not.toContain('is-collapse')

    const closed = await mountVertical({}, { device: 'mobile', sidebar: { opened: false } })
    const closedClass = closed.wrapper.find('aside').classes()
    expect(closedClass).toContain('is-mobile')
    expect(closedClass).not.toContain('is-open')
    expect(closedClass).toContain('-translate-x-full')
    // 移动端关闭抽屉不是桌面折叠，不应出现 is-collapse
    expect(closedClass).not.toContain('is-collapse')
  })

  it('关闭 showLogo 时不渲染侧栏 Logo', async () => {
    const { wrapper } = await mountVertical({ showLogo: false }, {})
    expect(wrapper.find('.sidebar-logo').exists()).toBe(false)
  })

  it('菜单重挂载后补一次高亮与展开态计算', async () => {
    const { wrapper, router } = await mountVertical({}, {})
    const menuVm = wrapper.findComponent(Menu).vm as unknown as {
      updateOpened?: () => void
      updateActiveName?: () => void
    }
    const updateOpened = vi.spyOn(menuVm, 'updateOpened').mockImplementation(() => undefined)
    const updateActiveName = vi
      .spyOn(menuVm, 'updateActiveName')
      .mockImplementation(() => undefined)

    await router.push('/about/intro')
    await nextTick()
    await nextTick()

    expect(updateOpened).toHaveBeenCalled()
    expect(updateActiveName).toHaveBeenCalled()
  })
})

const horizontalMenus: RouteVO[] = [
  {
    path: '/system',
    name: 'System',
    meta: { title: '系统管理' },
    children: [
      { path: '/system/user', name: 'SystemUser', meta: { title: '用户管理' } },
      { path: '/system/role', name: 'SystemRole', meta: { title: '角色管理' } },
    ],
  },
]

const nestedMenus: RouteVO[] = [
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
          { path: '/system/user/list', name: 'UserList', meta: { title: '用户列表' } },
          { path: '/system/user/detail', name: 'UserDetail', meta: { title: '用户详情' } },
        ],
      },
      { path: '/system/role', name: 'SystemRole', meta: { title: '角色管理' } },
    ],
  },
]

async function mountHorizontal(wholeMenus: RouteVO[]) {
  return mountWithPlugins(NavHorizontal, {
    routes: pageRoutes,
    // 关闭 transition stub，让下拉层成为 submenu 的直接子节点（真实 DOM 结构）
    stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true, transition: false },
    initialState: {
      permission: { wholeMenus },
      settings: { showLogo: true, title: '后台' },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      user: { username: 'admin' },
    },
  })
}

describe('layout / 横向侧栏', () => {
  it('左侧品牌区展示标题，点击回首页', async () => {
    const { wrapper, router } = await mountHorizontal(horizontalMenus)
    expect(wrapper.find('.horizontal-title').text()).toBe('后台')

    await router.push('/other')
    await wrapper.find('.horizontal-left').trigger('click')
    await flush()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('鼠标移入一级子菜单时写入视口坐标变量', async () => {
    const { wrapper } = await mountHorizontal(horizontalMenus)
    const submenu = wrapper.find('.horizontal-menu .ivu-menu-submenu')
    const drop = submenu.element.querySelector<HTMLElement>(':scope > .ivu-select-dropdown')
    expect(drop).not.toBeNull()

    await submenu.trigger('mouseover')

    expect(drop?.style.getPropertyValue('--h-drop-left')).toBe('8px')
    expect(drop?.style.getPropertyValue('--h-drop-top')).toBe('8px')
  })

  it('嵌套子菜单同样按自身位置定位', async () => {
    const { wrapper } = await mountHorizontal(nestedMenus)
    const submenus = wrapper.findAll('.horizontal-menu .ivu-menu-submenu')
    const nested = submenus[1]
    const drop = nested.element.querySelector<HTMLElement>(':scope > .ivu-select-dropdown')
    expect(drop).not.toBeNull()

    await nested.trigger('mouseover')
    expect(drop?.style.getPropertyValue('--h-drop-left')).not.toBe('')
  })

  it('菜单外元素或缺失下拉层时直接跳过定位', async () => {
    const { wrapper } = await mountHorizontal(horizontalMenus)

    // 目标在菜单区域内但不在任何子菜单里 → 不处理
    await wrapper.find('.horizontal-menu .ivu-menu').trigger('mouseover')

    // 目标在子菜单内，但没有直接子级下拉层 → 不处理
    const submenu = wrapper.find('.horizontal-menu .ivu-menu-submenu')
    submenu.element.querySelector(':scope > .ivu-select-dropdown')?.remove()
    await expect(submenu.trigger('mouseover')).resolves.toBeUndefined()
  })

  it('showLogo 关闭时不渲染品牌标题', async () => {
    const { wrapper } = await mountWithPlugins(NavHorizontal, {
      routes: pageRoutes,
      stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true },
      initialState: {
        permission: { wholeMenus: [] },
        settings: { showLogo: false, title: '后台' },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
        user: { username: 'admin' },
      },
    })
    expect(wrapper.find('.horizontal-title').exists()).toBe(false)
  })
})

/** mix 模式：无二级的一级直达叶子；含相对路径子项 */
const mixMenus: RouteVO[] = [
  { path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
  {
    path: '/guide',
    name: 'Guide',
    meta: { title: '指南' },
    children: [{ path: 'start', name: 'GuideStart', meta: { title: '开始' } }],
  },
]

/** mix 模式：一级有多个二级，用于固定/悬浮收起行为 */
const mixWithSecondary: RouteVO[] = [
  {
    path: '/',
    name: 'Home',
    meta: { title: '首页' },
    children: [
      { path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
      { path: '/workbench', name: 'Workbench', meta: { title: '工作台' } },
    ],
  },
]

function mountMix(
  wholeMenus: RouteVO[],
  options: { pinned?: boolean; stubActions?: boolean } = {},
) {
  return mountWithPlugins(NavMix, {
    routes: pageRoutes,
    stubActions: options.stubActions ?? true,
    initialState: {
      permission: { wholeMenus },
      settings: {
        showLogo: false,
        mixSecondaryPinned: options.pinned ?? true,
        mixSecondaryWidth: 200,
      },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
    },
    stubs: { SidebarLogo: true, SidebarItem: true },
  })
}

describe('layout / 混合模式边角', () => {
  it('一级没有二级栏时，点击直达可见叶子（含相对路径拼接）', async () => {
    const { wrapper, router } = await mountMix(mixMenus)
    const items = wrapper.findAll('.mix-primary .ivu-menu-item')
    expect(items).toHaveLength(2)

    await items[0].trigger('click')
    await flush()
    expect(router.currentRoute.value.path).toBe('/welcome')

    await items[1].trigger('click')
    await flush()
    expect(router.currentRoute.value.path).toBe('/guide/start')
  })

  it('固定态下点击页面不会收起二级栏', async () => {
    const { wrapper } = await mountMix(mixWithSecondary)
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()

    expect(wrapper.find('.mix-secondary').exists()).toBe(true)
  })

  it('鼠标移入双菜单区域会取消待执行的收起', async () => {
    const { wrapper } = await mountMix(mixWithSecondary)
    await wrapper.find('.mix-secondary__pin').trigger('click') // 取消固定，保持展开
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)

    await wrapper.find('.mix-primary').trigger('mouseleave')
    await wrapper.find('.mix-primary').trigger('mouseenter')
    await new Promise(resolve => setTimeout(resolve, 260))
    await nextTick()

    expect(wrapper.find('.mix-secondary').exists()).toBe(true)
  })

  it('按 Esc 收起悬浮二级栏', async () => {
    const { wrapper } = await mountMix(mixWithSecondary)
    await wrapper.find('.mix-secondary__pin').trigger('click')
    expect(wrapper.find('.mix-secondary').classes()).toContain('is-floating')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(wrapper.find('.mix-secondary').exists()).toBe(false)
  })
})

describe('layout / 侧栏 Logo 与工具按钮', () => {
  it('标题默认 z-admin，可被设置覆盖', async () => {
    const def = await mountWithPlugins(SidebarLogo, { routes: pageRoutes })
    expect(def.wrapper.find('.sidebar-logo__title').text()).toBe('z-admin')

    const custom = await mountWithPlugins(SidebarLogo, {
      routes: pageRoutes,
      initialState: { settings: { title: '运营后台' } },
    })
    expect(custom.wrapper.find('.sidebar-logo__title').text()).toBe('运营后台')

    // 标题为空时回退到默认名
    const fallback = await mountWithPlugins(SidebarLogo, {
      routes: pageRoutes,
      initialState: { settings: { title: '' } },
    })
    expect(fallback.wrapper.find('.sidebar-logo__title').text()).toBe('z-admin')
  })

  it('collapse 时隐藏标题并加折叠类名', async () => {
    const { wrapper } = await mountWithPlugins(SidebarLogo, {
      routes: pageRoutes,
      props: { collapse: true },
    })
    expect(wrapper.find('.sidebar-logo').classes()).toContain('is-collapse')
    expect(wrapper.find('.sidebar-logo__title').exists()).toBe(false)
  })

  it('点击 Logo 回到首页', async () => {
    const { wrapper, router } = await mountWithPlugins(SidebarLogo, { routes: pageRoutes })
    await router.push('/other')
    await wrapper.find('.sidebar-logo').trigger('click')
    await flush()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('折叠按钮按状态切换提示文案并抛出事件', async () => {
    const expanded = await mountWithPlugins(CollapseButton, { props: { collapse: false } })
    const expandedBtn = expanded.wrapper.find('button')
    expect(expandedBtn.attributes('title')).toBe('收起侧栏')
    await expandedBtn.trigger('click')
    expect(expanded.wrapper.emitted('toggleClick')).toHaveLength(1)

    const collapsed = await mountWithPlugins(CollapseButton, { props: { collapse: true } })
    expect(collapsed.wrapper.find('button').attributes('title')).toBe('展开侧栏')
  })

  it('未全屏时提示「全屏」，点击触发切换', async () => {
    const { wrapper } = await mountWithPlugins(SidebarFullScreen)
    const button = wrapper.find('button')
    expect(button.attributes('title')).toBe('全屏')
    await expect(button.trigger('click')).resolves.toBeUndefined()
  })

  it('浏览器已处于全屏时提示「退出全屏」', async () => {
    // useFullscreen 在 setup 时探测浏览器 API，故需在挂载前模拟全屏环境
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: document.documentElement,
    })
    Object.defineProperty(document, 'fullScreen', { configurable: true, value: true })
    try {
      const { wrapper } = await mountWithPlugins(SidebarFullScreen)
      expect(wrapper.find('button').attributes('title')).toBe('退出全屏')
    } finally {
      Reflect.deleteProperty(document, 'fullscreenElement')
      Reflect.deleteProperty(document, 'fullScreen')
    }
  })

  it('mix 二级栏宽度写回 store 后立即刷新', async () => {
    const { wrapper, pinia } = await mountMix(mixWithSecondary, { stubActions: false })
    const settings = useSettingsStore(pinia)
    settings.changeSetting('mixSecondaryWidth', 260)
    await nextTick()
    expect(wrapper.find('.mix-layout').attributes('style')).toContain('260px')
  })
})
