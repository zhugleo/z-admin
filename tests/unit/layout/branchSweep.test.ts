/**
 * 侧栏菜单项与混合布局的边角分支：
 * - SidebarItem：无 basePath 的顶层项、子项缺标题、外链走新窗口
 * - NavMix：相对路径子项拼接、一级菜单缺标题时的占位
 * - lay-tag：缺标题标签用 name 兜底、固定标签无关闭入口
 */
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import type { RouteVO } from '@/types/api'
import type { MultiTag } from '@/types/store'
import SidebarItem from '@/layout/components/lay-sidebar/components/SidebarItem.vue'
import NavMix from '@/layout/components/lay-sidebar/NavMix.vue'
import LayTag from '@/layout/components/lay-tag/index.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** 真实 MenuItem 依赖 Menu 的注入，这里用桩承接 props 断言 */
const MenuItemStub = defineComponent({
  name: 'MenuItem',
  props: {
    name: { type: String, default: '' },
    to: { type: [String, Object], default: '' },
    target: { type: String, default: '' },
    title: { type: String, default: '' },
  },
  setup(props) {
    return () =>
      h('div', {
        class: 'stub-menu-item',
        'data-name': props.name,
        'data-to': String(props.to),
        'data-target': props.target,
      })
  },
})

/** 需要检查文字渲染时改用保留默认插槽的桩 */
const MenuItemSlotStub = defineComponent({
  name: 'MenuItem',
  props: {
    name: { type: String, default: '' },
    to: { type: [String, Object], default: '' },
    target: { type: String, default: '' },
    title: { type: String, default: '' },
  },
  setup(_props, { slots }) {
    return () => h('div', { class: 'stub-menu-item' }, slots.default?.())
  },
})

const menuItem = (over: Partial<RouteVO>): RouteVO => ({
  path: '/demo',
  name: 'Demo',
  meta: { title: '演示' },
  ...over,
})

describe('SidebarItem / 边角分支', () => {
  it('顶层项不传 basePath 时直接用自身 path', async () => {
    const { wrapper } = await mountWithPlugins(SidebarItem, {
      props: { item: menuItem({ path: '/system', name: 'System' }) },
      stubs: { MenuItem: MenuItemStub },
    })

    expect(wrapper.get('.stub-menu-item').attributes('data-name')).toBe('/system')
  })

  it('未传 collapsed 时沿用全局折叠态，折叠且关闭文字则无文字', async () => {
    const { wrapper } = await mountWithPlugins(SidebarItem, {
      props: { item: menuItem({}) },
      initialState: {
        app: { device: 'desktop', sidebar: { opened: false, isClickCollapse: true } },
        settings: { collapseShowText: false },
      },
      stubs: { MenuItem: MenuItemSlotStub },
    })

    expect(wrapper.find('.menu-title').exists()).toBe(false)
  })

  it('容器显式传 collapsed=false 时覆盖全局折叠态', async () => {
    const { wrapper } = await mountWithPlugins(SidebarItem, {
      props: { item: menuItem({}), collapsed: false },
      initialState: {
        app: { device: 'desktop', sidebar: { opened: false, isClickCollapse: true } },
        settings: { collapseShowText: false },
      },
      stubs: { MenuItem: MenuItemSlotStub },
    })

    expect(wrapper.get('.menu-title').text()).toBe('演示')
  })

  it('唯一子项缺标题时不渲染文字，但路径按父子拼接', async () => {
    const { wrapper } = await mountWithPlugins(SidebarItem, {
      props: {
        item: menuItem({
          path: '/system',
          name: 'System',
          children: [{ path: 'user', name: 'SystemUser', meta: {} }],
        }),
      },
      stubs: { MenuItem: MenuItemStub },
    })

    expect(wrapper.get('.stub-menu-item').attributes('data-name')).toBe('/system/user')
    expect(wrapper.find('.menu-title').exists()).toBe(false)
  })

  it('外链项以新窗口打开', async () => {
    const { wrapper } = await mountWithPlugins(SidebarItem, {
      props: {
        item: menuItem({
          path: '/docs',
          name: 'Docs',
          meta: { title: '文档', link: 'https://example.com' },
        }),
        basePath: '',
      },
      stubs: { MenuItem: MenuItemStub },
    })

    const menu = wrapper.get('.stub-menu-item')
    expect(menu.attributes('data-to')).toBe('https://example.com')
    expect(menu.attributes('data-target')).toBe('_blank')
  })
})

describe('NavMix / 边角分支', () => {
  it('相对路径子项按一级路径拼接，一级缺标题时用「菜单」占位', async () => {
    const { wrapper, router } = await mountWithPlugins(NavMix, {
      routes: [
        { path: '/system', name: 'System', component: { template: '<div />' } },
        { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
      ],
      initialState: {
        permission: {
          wholeMenus: [
            menuItem({
              path: '/system',
              name: 'System',
              meta: {},
              children: [
                { path: 'user', name: 'SystemUser', meta: { title: '用户管理' } },
                { path: 'role', name: 'SystemRole', meta: { title: '角色管理' } },
              ],
            }),
          ],
        },
        settings: { collapseShowText: true, mixSecondaryPinned: true },
      },
    })
    await router.push('/system')
    await router.isReady()

    expect(wrapper.get('.mix-secondary__title').text()).toBe('菜单')
    expect(wrapper.text()).toContain('用户管理')
  })
})

describe('lay-tag / 边角分支', () => {
  const seeds: MultiTag[] = [
    { path: '/', name: 'Home', meta: { title: '首页', affix: true } },
    { path: '/untitled', name: 'UntitledPage', meta: {} },
    { path: '/pinned', name: 'Pinned', meta: { title: '已固定', fixedTag: true } },
  ]

  it('缺 meta.title 的标签用路由 name 兜底，固定标签不提供关闭按钮', async () => {
    const { wrapper } = await mountWithPlugins(LayTag, {
      routes: [
        { path: '/', name: 'Home', component: { template: '<div />' } },
        { path: '/untitled', name: 'UntitledPage', component: { template: '<div />' } },
        { path: '/pinned', name: 'Pinned', component: { template: '<div />' } },
      ],
      initialState: { multiTags: { multiTags: seeds } },
    })

    expect(wrapper.text()).toContain('UntitledPage')
    const pinned = wrapper.findAll('.lay-tag').find(tag => tag.text().includes('已固定'))
    expect(pinned?.find('.lay-tag__pin').exists()).toBe(true)
    expect(pinned?.find('.lay-tag__close').exists()).toBe(false)
  })
})
