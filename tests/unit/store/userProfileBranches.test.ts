/**
 * user store.updateProfile 的三条分支：
 * 业务码失败（带 message / 无 message）要抛错，成功则写回 store 与本地存储。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { updateUserProfile } from '@/api/user'
import { useUserStore } from '@/store/modules/user'

vi.mock('@/api/user', () => ({ updateUserProfile: vi.fn() }))

const mockedUpdate = vi.mocked(updateUserProfile)

const fullInfo = {
  avatar: '/a.png',
  username: 'admin',
  nickname: '管理员',
  roles: ['admin'],
  permissions: ['sys:user:add'],
  email: '',
  phone: '',
  bio: '',
}

describe('user store / updateProfile 分支', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('业务码失败时抛出后端 message', async () => {
    mockedUpdate.mockResolvedValueOnce({ code: 1000, message: '昵称已被占用', data: null } as never)
    const store = useUserStore()

    await expect(store.updateProfile({ nickname: 'x' })).rejects.toThrow('昵称已被占用')
  })

  it('业务码失败且无 message 时用默认文案', async () => {
    mockedUpdate.mockResolvedValueOnce({ code: 1000, message: '', data: null } as never)
    const store = useUserStore()

    await expect(store.updateProfile({ nickname: 'x' })).rejects.toThrow('资料修改失败')
  })

  it('成功时把最新资料写回 store', async () => {
    mockedUpdate.mockResolvedValueOnce({ code: 200, message: 'ok', data: fullInfo } as never)
    const store = useUserStore()

    await store.updateProfile({ nickname: '管理员' })

    expect(store.nickname).toBe('管理员')
    expect(store.permissions).toEqual(['sys:user:add'])
  })
})
