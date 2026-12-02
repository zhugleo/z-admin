/** 个人中心四分区：导航切换、偏好保存与账户弹窗入口。 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { useUserStore } from '@/store/modules/user'
import UserProfile from '@/views/user/profile/index.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const userState = {
  username: 'admin',
  nickname: '管理员',
  avatar: '',
  roles: ['admin'],
  permissions: ['*:*:*'],
  email: 'admin@example.com',
  phone: '13900001111',
  bio: '简介',
  securityQuestion: '',
  securityAnswer: '',
  notifications: { account: true, system: true, todo: true },
}

async function mountProfile() {
  return mountWithPlugins(UserProfile, { initialState: { user: userState } })
}

describe('views / 个人中心', () => {
  it('左侧四个分区可切换，默认展示个人信息', async () => {
    const { wrapper } = await mountProfile()
    const items = wrapper.findAll('.profile-nav__item')
    expect(items).toHaveLength(4)
    expect(wrapper.find('.profile-title').text()).toBe('个人信息')
    expect(wrapper.text()).toContain('更新头像')

    await items[1].trigger('click')
    expect(wrapper.find('.profile-title').text()).toBe('偏好设置')
    expect(wrapper.text()).toContain('待办任务')

    await items[2].trigger('click')
    await flushPromises()
    expect(wrapper.find('.profile-title').text()).toBe('安全日志')
    expect(wrapper.text()).toContain('IP 地址')

    await items[3].trigger('click')
    expect(wrapper.find('.profile-title').text()).toBe('账户管理')
    expect(wrapper.text()).toContain('密保问题')
  })

  it('偏好开关改动后写回 user store', async () => {
    const { wrapper, pinia } = await mountProfile()
    const items = wrapper.findAll('.profile-nav__item')
    await items[1].trigger('click')
    await wrapper.find('.ivu-switch').trigger('click')
    expect(useUserStore(pinia).updateProfile).toHaveBeenCalledWith({
      notifications: { account: false, system: true, todo: true },
    })
  })

  it('账户管理四项均有修改入口，点击弹出对应表单', async () => {
    const { wrapper } = await mountProfile()
    const items = wrapper.findAll('.profile-nav__item')
    await items[3].trigger('click')
    const editButtons = wrapper.findAll('.profile-account-item button')
    expect(editButtons).toHaveLength(4)

    await editButtons[0].trigger('click')
    expect(document.body.textContent).toContain('修改账户密码')
  })
})
