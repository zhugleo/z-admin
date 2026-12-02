/**
 * 左侧菜单混合模式：深色一级栏 + 浅色二级栏。
 * 旧形态（顶部一级菜单 + 左侧二级）已删除，这里锁住结构与固定/悬浮行为。
 */
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { useSettingsStore } from '@/store/modules/settings'
import NavMix from '@/layout/components/lay-sidebar/NavMix.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'
import type { RouteVO } from '@/types/api'

const menus: RouteVO[] = [
  {
    path: '/',
    name: 'Home',
    meta: { title: '首页' },
    children: [
      { path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
      { path: '/workbench', name: 'Workbench', meta: { title: '工作台' } },
    ],
  },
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

function mountMix(wholeMenus: RouteVO[]) {
  return mountWithPlugins(NavMix, {
    initialState: {
      permission: { wholeMenus },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
    },
    stubs: { SidebarLogo: true, SidebarItem: true },
  })
}

/** jsdom 没有 PointerEvent，用 MouseEvent 冒充（两者都有 clientX） */
function pointer(type: string, clientX: number): Event {
  return new MouseEvent(type, { bubbles: true, clientX })
}

describe('layout / 左侧菜单混合模式', () => {
  it('渲染深色一级栏与浅色二级栏，不再有顶部一级菜单', async () => {
    const { wrapper } = await mountMix(menus)

    expect(wrapper.find('.mix-primary').exists()).toBe(true)
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)
    expect(wrapper.find('.mix-header').exists()).toBe(false)
    expect(wrapper.find('.mix-secondary__head').text()).toBe('首页')
    expect(wrapper.findAll('.mix-primary .ivu-menu-item')).toHaveLength(2)
  })

  it('一级只有一个叶子子项时不渲染二级栏', async () => {
    const { wrapper } = await mountMix([
      {
        path: '/',
        name: 'Home',
        meta: { title: '首页' },
        children: [{ path: '/welcome', name: 'Welcome', meta: { title: '首页' } }],
      },
    ])
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)
  })

  it('固定图标切换二级栏的占位 / 悬浮形态', async () => {
    const { wrapper } = await mountMix(menus)
    const pin = wrapper.find('.mix-secondary__pin')

    expect(pin.attributes('title')).toBe('取消固定')
    expect(wrapper.find('.mix-secondary').classes()).not.toContain('is-floating')

    await pin.trigger('click')
    expect(wrapper.find('.mix-secondary').classes()).toContain('is-floating')
    expect(pin.attributes('title')).toBe('固定')

    await pin.trigger('click')
    expect(wrapper.find('.mix-secondary').classes()).not.toContain('is-floating')
  })

  it('点击一级只切换二级栏，不预选页面也不跳转', async () => {
    const { wrapper, router } = await mountMix(menus)
    const items = wrapper.findAll('.mix-primary .ivu-menu-item')
    expect(items).toHaveLength(2)

    await items[1].trigger('click')
    expect(wrapper.find('.mix-secondary__head').text()).toBe('系统管理')
    // 一级项不再带 to，点击后路由保持不动，等用户点二级项
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('取消固定后 hover 不展开，点击一级才展开', async () => {
    const { wrapper } = await mountMix(menus)
    await wrapper.find('.mix-secondary__pin').trigger('click') // 取消固定 → 悬浮但仍展开

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)

    await wrapper.findAll('.mix-primary .ivu-menu-item')[1].trigger('mouseenter')
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)

    await wrapper.findAll('.mix-primary .ivu-menu-item')[1].trigger('click')
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)
    expect(wrapper.find('.mix-secondary').classes()).toContain('is-floating')
  })

  it('悬浮态鼠标移出双菜单区域后自动收起', async () => {
    const { wrapper } = await mountMix(menus)
    await wrapper.find('.mix-secondary__pin').trigger('click') // 取消固定 → 悬浮
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)

    await wrapper.find('.mix-primary').trigger('mouseleave')
    await new Promise(resolve => setTimeout(resolve, 260))
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)
  })

  it('拖右边缘调宽并在松手时落库', async () => {
    const { wrapper, pinia } = await mountMix(menus)
    const settings = useSettingsStore(pinia)

    await wrapper.find('.mix-secondary__resizer').trigger('pointerdown', { clientX: 300 })
    window.dispatchEvent(pointer('pointermove', 360))
    await nextTick()
    // 拖拽过程中面板宽度先走本地值（宽度变量挂在根节点上）
    expect(wrapper.find('.mix-layout').attributes('style')).toContain('260px')
    expect(settings.mixSecondaryWidth).toBe(200)

    window.dispatchEvent(pointer('pointerup', 360))
    await nextTick()
    expect(settings.mixSecondaryWidth).toBe(260)
  })

  it('拖拽宽度被收敛到上下限', async () => {
    const { wrapper, pinia } = await mountMix(menus)
    const settings = useSettingsStore(pinia)

    await wrapper.find('.mix-secondary__resizer').trigger('pointerdown', { clientX: 300 })
    window.dispatchEvent(pointer('pointermove', 900))
    window.dispatchEvent(pointer('pointerup', 900))
    await nextTick()
    expect(settings.mixSecondaryWidth).toBe(320)

    await wrapper.find('.mix-secondary__resizer').trigger('pointerdown', { clientX: 300 })
    window.dispatchEvent(pointer('pointermove', 0))
    window.dispatchEvent(pointer('pointerup', 0))
    await nextTick()
    expect(settings.mixSecondaryWidth).toBe(168)
  })

  it('双击右边缘恢复 200px', async () => {
    const { wrapper, pinia } = await mountMix(menus)
    const settings = useSettingsStore(pinia)
    settings.changeSetting('mixSecondaryWidth', 288)
    await nextTick()

    await wrapper.find('.mix-secondary__resizer').trigger('dblclick')
    expect(settings.mixSecondaryWidth).toBe(200)
  })

  it('悬浮态选中二级项后收起', async () => {
    const { wrapper } = await mountMix(menus)
    await wrapper.find('.mix-secondary__pin').trigger('click') // 取消固定
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)

    await wrapper.find('.mix-secondary__menu').trigger('click')
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(false)
  })

  it('固定态鼠标移出不会收起', async () => {
    const { wrapper } = await mountMix(menus)
    await wrapper.find('.mix-primary').trigger('mouseleave')
    await new Promise(resolve => setTimeout(resolve, 260))
    await nextTick()
    expect(wrapper.find('.mix-secondary').exists()).toBe(true)
  })

  it('侧栏折叠设置不隐藏二级菜单文字', async () => {
    // 真实 SidebarItem：侧栏处于折叠态且关闭「折叠菜单显示文字」，二级栏仍须保留文字
    const { wrapper } = await mountWithPlugins(NavMix, {
      initialState: {
        permission: { wholeMenus: menus },
        app: { device: 'desktop', sidebar: { opened: false, isClickCollapse: true } },
        settings: { collapseShowText: false, mixSecondaryPinned: true },
      },
    })

    expect(wrapper.findAll('.mix-secondary .menu-title').map(node => node.text())).toEqual([
      '首页',
      '工作台',
    ])
  })
})
