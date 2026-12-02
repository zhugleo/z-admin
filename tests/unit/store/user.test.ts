import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore, useUserStoreHook } from '@/store/modules/user'
import { getUserInfoFromStorage } from '@/utils/auth'
import type { UserInfo } from '@/api/user'

const info: UserInfo = {
  avatar: '/avatar.png',
  username: 'admin',
  nickname: '管理员',
  roles: ['admin'],
  permissions: ['system:user:add'],
}

describe('user store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('本地无数据时初始状态为空', () => {
    const store = useUserStore()
    expect(store.token).toBe('')
    expect(store.roles).toEqual([])
    expect(store.permissions).toEqual([])
    expect(store.isRemembered).toBe(false)
  })

  it('单个 setter 更新对应字段', () => {
    const store = useUserStore()
    store.setToken('tk')
    store.setAvatar('/a.png')
    store.setUsername('u')
    store.setNickname('n')
    store.setRoles(['r1'])
    store.setPermissions(['p1'])
    expect(store.token).toBe('tk')
    expect(store.avatar).toBe('/a.png')
    expect(store.username).toBe('u')
    expect(store.nickname).toBe('n')
    expect(store.roles).toEqual(['r1'])
    expect(store.permissions).toEqual(['p1'])
  })

  it('setUserInfo 一次性写入并持久化到本地', () => {
    const store = useUserStore()
    store.setToken('tk')
    store.setUserInfo(info)
    expect(store.nickname).toBe('管理员')
    expect(store.roles).toEqual(['admin'])
    expect(store.permissions).toEqual(['system:user:add'])
    expect(getUserInfoFromStorage()?.username).toBe('admin')
  })

  it('updateProfile 修改资料后回写 store 与本地存储', async () => {
    const store = useUserStore()
    store.setToken('tk')
    store.setUserInfo(info)
    await store.updateProfile({ nickname: '改后昵称', avatar: '/new-avatar.png' })
    expect(store.nickname).toBe('改后昵称')
    expect(store.avatar).toBe('/new-avatar.png')
    expect(getUserInfoFromStorage()?.nickname).toBe('改后昵称')
  })

  it('updateProfile 支持扩展资料与通知偏好并持久化', async () => {
    const store = useUserStore()
    store.setToken('tk')
    store.setUserInfo(info)
    await store.updateProfile({
      email: 'a@b.com',
      phone: '13900001111',
      bio: '简介',
      securityQuestion: '出生城市',
      notifications: { account: false, system: true, todo: false },
    })
    expect(store.email).toBe('a@b.com')
    expect(store.phone).toBe('13900001111')
    expect(store.bio).toBe('简介')
    expect(store.securityQuestion).toBe('出生城市')
    expect(store.notifications.todo).toBe(false)
    expect(getUserInfoFromStorage()?.email).toBe('a@b.com')
  })

  it('setRemembered 记住我设置', () => {
    const store = useUserStore()
    store.setRemembered(true, 7)
    expect(store.isRemembered).toBe(true)
    expect(store.loginDay).toBe(7)
  })

  it('reset 清空登录态并移除本地用户信息', () => {
    const store = useUserStore()
    store.setToken('tk')
    store.setUserInfo(info)
    store.reset()
    expect(store.token).toBe('')
    expect(store.roles).toEqual([])
    expect(store.permissions).toEqual([])
    expect(store.isRemembered).toBe(false)
    expect(getUserInfoFromStorage()).toBeNull()
  })

  it('hook 入口返回同一 store 实例', () => {
    expect(useUserStoreHook()).toBe(useUserStore())
  })
})
