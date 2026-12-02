/**
 * 顶部菜单模式：右侧操作区必须保留搜索与通知入口。
 * 顶部模式曾因重写 NavHorizontal 丢掉这两个入口，这里锁住。
 */
import { describe, expect, it } from 'vitest'
import NavHorizontal from '@/layout/components/lay-sidebar/NavHorizontal.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const menusWithSubmenu = [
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

async function mountHorizontal(wholeMenus: unknown[] = []) {
  return mountWithPlugins(NavHorizontal, {
    stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true, SidebarItem: true },
    initialState: {
      permission: { wholeMenus },
      settings: { showLogo: true },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      user: { username: 'admin' },
    },
  })
}

async function mountHorizontalWithMenu() {
  return mountWithPlugins(NavHorizontal, {
    stubs: { LaySearch: true, LayNotice: true, SidebarFullScreen: true },
    initialState: {
      permission: { wholeMenus: menusWithSubmenu },
      settings: { showLogo: true },
      app: { device: 'desktop', sidebar: { opened: true, isClickCollapse: false } },
      user: { username: 'admin' },
    },
  })
}

describe('layout / 顶部菜单模式', () => {
  it('右侧保留搜索、通知、全屏与设置入口', async () => {
    const { wrapper } = await mountHorizontal()
    expect(wrapper.find('.horizontal-right').exists()).toBe(true)
    expect(wrapper.find('lay-search-stub').exists()).toBe(true)
    expect(wrapper.find('lay-notice-stub').exists()).toBe(true)
    expect(wrapper.find('.horizontal-setting').exists()).toBe(true)
  })

  it('子菜单渲染出下拉层，鼠标移入不报错', async () => {
    const { wrapper } = await mountHorizontalWithMenu()
    const submenu = wrapper.find('.horizontal-menu .ivu-menu-submenu')
    expect(submenu.exists()).toBe(true)
    expect(submenu.find('.ivu-select-dropdown').exists()).toBe(true)

    // 定位计算由 dropdownPosition 单测覆盖，这里只保证事件链路通
    await expect(submenu.trigger('mouseover')).resolves.toBeUndefined()
  })
})
