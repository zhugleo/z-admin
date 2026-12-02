/**
 * 账号下拉：两个头部共用的账号入口必须同时具备个人中心与退出系统，
 * 且头像为空时由 ReAvatar 接手文字头像回退（这里只锁下拉行为）。
 */
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { useUserStore } from '@/store/modules/user'
import UserMenu from '@/layout/components/lay-navbar/UserMenu.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const dropdownStub = defineComponent({
  name: 'DropdownStub',
  setup(_props, { slots }) {
    return () => h('div', { class: 'dropdown-stub' }, [slots.default?.(), slots.list?.()])
  },
})

const menuStub = defineComponent({
  name: 'DropdownMenuStub',
  setup(_props, { slots }) {
    return () => h('div', { class: 'dropdown-menu-stub' }, [slots.default?.()])
  },
})

const itemStub = defineComponent({
  name: 'DropdownItemStub',
  setup(_props, { slots, attrs }) {
    return () =>
      h('button', { class: 'dropdown-item-stub', onClick: attrs.onClick as () => void }, [
        slots.default?.(),
      ])
  },
})

const stubs = {
  Dropdown: dropdownStub,
  DropdownMenu: menuStub,
  DropdownItem: itemStub,
  Icon: true,
  ReAvatar: true,
}

async function mountUserMenu(props: Record<string, unknown> = {}) {
  return mountWithPlugins(UserMenu, {
    props,
    stubs,
    initialState: { user: { username: 'admin', nickname: '超级管理员', avatar: '' } },
  })
}

describe('layout / 账号下拉', () => {
  it('同时提供个人中心与退出系统，个人中心跳到资料页', async () => {
    const { wrapper, router } = await mountUserMenu()
    const items = wrapper.findAll('.dropdown-item-stub')
    expect(items).toHaveLength(2)
    expect(items[0].text()).toContain('个人中心')
    expect(items[1].text()).toContain('退出系统')

    await items[0].trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/user/profile')
  })

  it('退出系统调用用户 store 的 reset', async () => {
    const { wrapper, pinia } = await mountUserMenu()
    const items = wrapper.findAll('.dropdown-item-stub')
    await items[1].trigger('click')
    expect(useUserStore(pinia).reset).toHaveBeenCalled()
  })

  it('窄屏传 show-name=false 时只留头像', async () => {
    const { wrapper } = await mountUserMenu({ showName: false })
    expect(wrapper.find('.user-menu__name').exists()).toBe(false)
    expect(wrapper.find('re-avatar-stub').exists()).toBe(true)
  })
})
