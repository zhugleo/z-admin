/**
 * 标签页联动菜单定位：共享请求通道与容器内滚动工具。
 * 原生 scrollIntoView 会带着整页滚，这里只锁「滚对应容器」的行为。
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'
import NavVertical from '@/layout/components/lay-sidebar/NavVertical.vue'
import NavMix from '@/layout/components/lay-sidebar/NavMix.vue'
import NavHorizontal from '@/layout/components/lay-sidebar/NavHorizontal.vue'
import LayTag from '@/layout/components/lay-tag/index.vue'
import {
  findMenuElement,
  onMenuReveal,
  requestMenuReveal,
  revealMenuPath,
  scrollElementIntoView,
} from '@/layout/hooks/useMenuReveal'
import { mountWithPlugins } from '../../utils/mountWithPlugins'
import type { RouteVO } from '@/types/api'

function rect(top: number, height: number, left = 0, width = 100): DOMRect {
  return {
    top,
    bottom: top + height,
    left,
    right: left + width,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect
}

function container(size: { top: number; height: number; left?: number; width?: number }) {
  const el = document.createElement('div')
  el.getBoundingClientRect = () => rect(size.top, size.height, size.left ?? 0, size.width ?? 200)
  Object.defineProperty(el, 'clientHeight', { value: size.height, configurable: true })
  Object.defineProperty(el, 'clientWidth', { value: size.width ?? 200, configurable: true })
  return el
}

function target(path: string, box: { top: number; height: number; left?: number; width?: number }) {
  const el = document.createElement('a')
  el.dataset.menuPath = path
  el.getBoundingClientRect = () => rect(box.top, box.height, box.left ?? 0, box.width ?? 100)
  return el
}

function setBox(
  el: HTMLElement,
  box: { top: number; height: number; left?: number; width?: number },
): void {
  el.getBoundingClientRect = () => rect(box.top, box.height, box.left ?? 0, box.width ?? 200)
  Object.defineProperty(el, 'clientHeight', { value: box.height, configurable: true })
  Object.defineProperty(el, 'clientWidth', { value: box.width ?? 200, configurable: true })
}

describe('layout / 菜单定位工具', () => {
  it('按 data-menu-path 精确查找，空值直接返回 null', () => {
    const box = container({ top: 0, height: 100 })
    const item = target('/system/user', { top: 10, height: 20 })
    box.appendChild(item)

    expect(findMenuElement(box, '/system/user')).toBe(item)
    expect(findMenuElement(box, '/system')).toBeNull()
    expect(findMenuElement(null, '/system/user')).toBeNull()
    expect(findMenuElement(box, '')).toBeNull()
  })

  it('目标在容器上方时向上滚，并留 8px 余量', () => {
    const box = container({ top: 0, height: 100 })
    const item = target('/a', { top: -20, height: 20 })
    box.scrollTop = 40

    expect(scrollElementIntoView(box, item, 'y')).toBe(true)
    expect(box.scrollTop).toBe(12)
  })

  it('目标在容器下方时向下滚，已可见时不滚动', () => {
    const box = container({ top: 0, height: 100 })
    const item = target('/a', { top: 120, height: 20 })

    expect(scrollElementIntoView(box, item, 'y')).toBe(true)
    expect(box.scrollTop).toBe(48)

    const visible = target('/b', { top: 20, height: 20 })
    expect(scrollElementIntoView(box, visible, 'y')).toBe(false)
    expect(box.scrollTop).toBe(48)
  })

  it('横向滚动只改 scrollLeft，找不到目标时不滚', () => {
    const box = container({ top: 0, height: 40, width: 200 })
    const item = target('/system', { top: 0, height: 40, left: 260, width: 80 })
    box.appendChild(item)

    expect(revealMenuPath(box, '/system', 'x')).toBe(true)
    expect(box.scrollLeft).toBe(148)
    expect(box.scrollTop).toBe(0)
    expect(revealMenuPath(box, '/missing', 'x')).toBe(false)
  })

  it('横向目标在左侧时向左滚，已可见时不滚', () => {
    const box = container({ top: 0, height: 40, width: 200 })
    const item = target('/system', { top: 0, height: 40, left: -30, width: 80 })
    box.scrollLeft = 80
    box.appendChild(item)

    expect(revealMenuPath(box, '/system', 'x')).toBe(true)
    expect(box.scrollLeft).toBe(42)

    const visible = target('/about', { top: 0, height: 40, left: 40, width: 80 })
    box.appendChild(visible)
    expect(revealMenuPath(box, '/about', 'x')).toBe(false)
  })

  it('同一路径重复请求也会通知订阅者，空路径忽略', async () => {
    const paths: string[] = []
    const stop = onMenuReveal(path => paths.push(path))

    requestMenuReveal('/system/user')
    await flushPromises()
    requestMenuReveal('/system/user')
    await flushPromises()
    requestMenuReveal('')
    await flushPromises()

    expect(paths).toEqual(['/system/user', '/system/user'])
    stop()
  })
})

const revealMenus: RouteVO[] = [
  {
    path: '/',
    name: 'Home',
    meta: { title: '首页' },
    children: [{ path: '/welcome', name: 'Welcome', meta: { title: '首页' } }],
  },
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

const revealRoutes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: { template: '<div />' } },
  { path: '/welcome', name: 'Welcome', component: { template: '<div />' } },
  { path: '/system/user/detail', name: 'UserDetail', component: { template: '<div />' } },
  { path: '/system/role', name: 'SystemRole', component: { template: '<div />' } },
]

describe('layout / 三种布局的菜单定位分支', () => {
  it('竖向菜单：展开祖先链后滚到具体子路由', async () => {
    const { wrapper, router } = await mountWithPlugins(NavVertical, {
      routes: revealRoutes,
      initialState: {
        permission: { wholeMenus: revealMenus },
        settings: { showLogo: false, collapseShowText: false },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const scrollBox = wrapper.find('.sidebar-menu-wrap').element as HTMLElement
    const leaf = wrapper.find('[data-menu-path="/system/user/detail"]').element as HTMLElement
    expect(leaf).toBeTruthy()
    setBox(scrollBox, { top: 0, height: 100 })
    setBox(leaf, { top: 120, height: 20 })

    requestMenuReveal('/system/user/detail')
    await flushPromises()
    expect(scrollBox.scrollTop).toBe(48)
  })

  it('混合模式固定二级：一级和二级同时滚到目标', async () => {
    const { wrapper, router } = await mountWithPlugins(NavMix, {
      routes: revealRoutes,
      stubs: { SidebarLogo: true },
      initialState: {
        permission: { wholeMenus: revealMenus },
        settings: { showLogo: false, mixSecondaryPinned: true, mixSecondaryWidth: 200 },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const primary = wrapper.find('.mix-primary').element as HTMLElement
    const secondary = wrapper.find('.mix-secondary__menu').element as HTMLElement
    const top = wrapper.find('.mix-primary [data-menu-path="/system"]').element as HTMLElement
    const leaf = wrapper.find('.mix-secondary__menu [data-menu-path="/system/user/detail"]')
      .element as HTMLElement
    setBox(primary, { top: 0, height: 100 })
    setBox(top, { top: 300, height: 40 })
    setBox(secondary, { top: 0, height: 100 })
    setBox(leaf, { top: 140, height: 20 })

    requestMenuReveal('/system/user/detail')
    await flushPromises()
    expect(primary.scrollTop).toBe(248)
    expect(secondary.scrollTop).toBe(68)
  })

  it('混合模式悬浮二级：点标签只滚一级，面板打开后再滚二级', async () => {
    const { wrapper, router } = await mountWithPlugins(NavMix, {
      routes: revealRoutes,
      stubs: { SidebarLogo: true },
      initialState: {
        permission: { wholeMenus: revealMenus },
        settings: { showLogo: false, mixSecondaryPinned: false, mixSecondaryWidth: 200 },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const primary = wrapper.find('.mix-primary').element as HTMLElement
    const top = wrapper.find('.mix-primary [data-menu-path="/system"]').element as HTMLElement
    setBox(primary, { top: 0, height: 100 })
    setBox(top, { top: 300, height: 40 })

    requestMenuReveal('/system/user/detail')
    await flushPromises()
    expect(primary.scrollTop).toBe(248)
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)

    await wrapper.find('.mix-primary [data-menu-path="/system"]').trigger('click')
    await flushPromises()
    const secondary = wrapper.find('.mix-secondary__menu').element as HTMLElement
    const leaf = wrapper.find('.mix-secondary__menu [data-menu-path="/system/user/detail"]')
      .element as HTMLElement
    setBox(secondary, { top: 0, height: 100 })
    setBox(leaf, { top: 140, height: 20 })

    // 面板打开触发的滚动已经跑过一次，再请求一次验证面板内定位生效
    requestMenuReveal('/system/user/detail')
    await flushPromises()
    expect(secondary.scrollTop).toBe(68)
  })

  it('混合模式固定二级：多级路由默认展开父级', async () => {
    const deepMenus: RouteVO[] = [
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
          { path: '/system/role', name: 'Role', meta: { title: '角色管理' } },
        ],
      },
    ]
    const { wrapper, router } = await mountWithPlugins(NavMix, {
      routes: revealRoutes,
      stubs: { SidebarLogo: true },
      initialState: {
        permission: { wholeMenus: deepMenus },
        settings: { showLogo: false, mixSecondaryPinned: true, mixSecondaryWidth: 200 },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const parent = wrapper.find('.mix-secondary__menu [data-menu-path="/system/user"]')
      .element as HTMLElement
    const leaf = wrapper.find('.mix-secondary__menu [data-menu-path="/system/user/detail"]')
      .element as HTMLElement
    expect(parent).toBeTruthy()
    expect(parent.classList.contains('ivu-menu-opened')).toBe(true)
    expect(leaf).toBeTruthy()
  })

  it('顶部菜单：标签点击只滚一级，下拉打开时把目标滚进可视区', async () => {
    const { wrapper, router } = await mountWithPlugins(NavHorizontal, {
      routes: revealRoutes,
      stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true, UserMenu: true },
      initialState: {
        permission: { wholeMenus: revealMenus },
        settings: { showLogo: false },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
        user: { username: 'admin' },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const bar = wrapper.find('.horizontal-menu').element as HTMLElement
    const top = wrapper.find('.horizontal-menu [data-menu-path="/system"]').element as HTMLElement
    setBox(bar, { top: 0, height: 56, left: 0, width: 200 })
    setBox(top, { top: 0, height: 56, left: 300, width: 100 })

    requestMenuReveal('/system/user/detail')
    await flushPromises()
    expect(bar.scrollLeft).toBe(208)

    top.classList.add('ivu-menu-opened')
    const drop = top.querySelector('.ivu-select-dropdown') as HTMLElement
    setBox(drop, { top: 20, height: 760 })
    const leaf = drop.querySelector('[data-menu-path="/system/user/detail"]') as HTMLElement
    expect(leaf).toBeTruthy()
    setBox(leaf, { top: 760, height: 20 })

    top.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 700))
    await flushPromises()

    expect(drop.style.maxHeight).toBeTruthy()
    expect(drop.scrollTop).toBeGreaterThan(0)

    // 下拉本来就放得下时不该被限高，避免正常短菜单被压出滚动条
    setBox(drop, { top: 0, height: 100 })
    top.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 700))
    await flushPromises()
    expect(drop.style.maxHeight).toBe('')
  })

  it('顶部菜单：首页一级折叠成叶子时按叶子路径滚动', async () => {
    const homeMenus: RouteVO[] = [
      {
        path: '/',
        name: 'Home',
        meta: { title: '首页' },
        children: [{ path: '/welcome', name: 'Welcome', meta: { title: '首页' } }],
      },
    ]
    const { wrapper, router } = await mountWithPlugins(NavHorizontal, {
      routes: revealRoutes,
      stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true, UserMenu: true },
      initialState: {
        permission: { wholeMenus: homeMenus },
        settings: { showLogo: false },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
        user: { username: 'admin' },
      },
    })
    await router.push('/welcome')
    await flushPromises()

    const bar = wrapper.find('.horizontal-menu').element as HTMLElement
    const home = wrapper.find('.horizontal-menu [data-menu-path="/welcome"]').element as HTMLElement
    expect(home).toBeTruthy()
    expect(wrapper.find('.horizontal-menu [data-menu-path="/"]').exists()).toBe(false)
    setBox(bar, { top: 0, height: 56, left: 0, width: 200 })
    setBox(home, { top: 0, height: 56, left: 300, width: 100 })

    requestMenuReveal('/welcome')
    await flushPromises()
    expect(bar.scrollLeft).toBe(208)
  })

  it('顶部菜单：三级目标先展开父级再定位', async () => {
    const deepMenus: RouteVO[] = [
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
          { path: '/system/role', name: 'Role', meta: { title: '角色管理' } },
        ],
      },
    ]
    const { wrapper, router } = await mountWithPlugins(NavHorizontal, {
      routes: revealRoutes,
      stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true, UserMenu: true },
      initialState: {
        permission: { wholeMenus: deepMenus },
        settings: { showLogo: false },
        app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
        user: { username: 'admin' },
      },
    })
    await router.push('/system/user/detail')
    await flushPromises()

    const top = wrapper.find('.horizontal-menu [data-menu-path="/system"]').element as HTMLElement
    const drop = top.querySelector('.ivu-select-dropdown') as HTMLElement
    const nested = drop.querySelector('[data-menu-path="/system/user"]') as HTMLElement
    const leaf = drop.querySelector('[data-menu-path="/system/user/detail"]') as HTMLElement
    expect(nested).toBeTruthy()
    expect(leaf).toBeTruthy()
    setBox(drop, { top: 0, height: 100 })
    setBox(leaf, { top: 120, height: 20 })

    // 标签定位本身就应展开一级与父级，不依赖用户先 hover
    requestMenuReveal('/system/user/detail')
    await new Promise(resolve => setTimeout(resolve, 700))
    await flushPromises()

    expect(top.classList.contains('ivu-menu-opened')).toBe(true)
    expect(nested.classList.contains('ivu-menu-opened')).toBe(true)
    expect(leaf.parentElement?.parentElement).toBeTruthy()

    // 已经展开的父级不应重复派发 mouseenter，再触发一次覆盖该分支
    requestMenuReveal('/system/user/detail')
    await new Promise(resolve => setTimeout(resolve, 700))
    await flushPromises()
    expect(nested.classList.contains('ivu-menu-opened')).toBe(true)

    const bar = wrapper.find('.horizontal-menu').element as HTMLElement
    bar.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    await flushPromises()
  })
})

describe('layout / 标签栏触发定位', () => {
  it('点当前标签、普通导航与 activePath 路由都会请求菜单定位', async () => {
    const seen: string[] = []
    const Probe = defineComponent({
      name: 'RevealProbe',
      setup() {
        onMenuReveal(path => seen.push(path))
        return () => null
      },
    })
    const Host = defineComponent({
      name: 'TagHost',
      components: { RevealProbe: Probe, LayTag },
      template: '<div><RevealProbe /><LayTag /></div>',
    })
    const tagRoutes: RouteRecordRaw[] = [
      ...revealRoutes,
      {
        path: '/active',
        name: 'Active',
        component: { template: '<div />' },
        meta: { title: '覆盖高亮', activePath: '/system/user' },
      },
    ]
    const { wrapper, router } = await mountWithPlugins(Host, {
      routes: tagRoutes,
      stubActions: false,
      initialState: {
        multiTags: {
          multiTags: [
            { path: '/', name: 'Home', meta: { title: '首页', affix: true } },
            { path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
          ],
        },
        settings: { hideTabs: false },
      },
    })
    await router.isReady()
    await flushPromises()
    seen.length = 0

    const home = wrapper
      .findAll('.lay-tag')
      .find(el => el.find('.lay-tag__title').text() === '首页')!
    home.element.click()
    await flushPromises()
    expect(seen).toContain('/')

    await router.push('/welcome')
    await flushPromises()
    expect(seen).toContain('/welcome')

    await router.push('/active')
    await flushPromises()
    expect(seen).toContain('/system/user')

    // 标签管理面板里点当前标签也走定位（activePath 覆盖路径同样生效）
    seen.length = 0
    await wrapper.find('[aria-label="标签管理"]').trigger('click')
    await flushPromises()
    const current = Array.from(
      document.body.querySelectorAll<HTMLElement>('.lay-tag-panel__title'),
    ).find(el => el.textContent?.trim() === '覆盖高亮')!
    current.closest('button')!.click()
    await flushPromises()
    expect(seen).toContain('/system/user')
  })
})
