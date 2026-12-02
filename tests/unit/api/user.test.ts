/**
 * 用户接口（Mock 分支）：登录 / 刷新 / 用户信息 / 退出。
 * 四个函数分别走 mock，锁住返回结构，避免契约变更时登录链路静默坏掉。
 */
import { describe, expect, it } from 'vitest'
import {
  changeUserPassword,
  getSecurityLogs,
  getUserInfo,
  login,
  logout,
  refreshToken,
  updateUserProfile,
} from '@/api/user'
import { resetMockUser } from '../../../mock/user'

describe('api / 用户接口', () => {
  it('登录返回令牌与过期时间', async () => {
    const res = await login({ username: 'admin', password: '123456' })
    expect(res.code).toBe(200)
    expect(res.data.accessToken).toBeTruthy()
    expect(res.data.refreshToken).toBeTruthy()
  })

  it('刷新令牌返回新的 accessToken', async () => {
    const res = await refreshToken({ refreshToken: 'old-token' })
    expect(res.code).toBe(200)
    expect(res.data.accessToken).toContain('refreshed')
  })

  it('获取用户信息包含角色与权限', async () => {
    const res = await getUserInfo()
    expect(res.code).toBe(200)
    expect(res.data.username).toBeTruthy()
    expect(Array.isArray(res.data.roles)).toBe(true)
  })

  it('退出登录返回空数据', async () => {
    const res = await logout()
    expect(res.code).toBe(200)
    expect(res.data).toBeNull()
  })

  it('修改个人资料返回更新后的用户信息，且不影响角色权限', async () => {
    resetMockUser()
    const res = await updateUserProfile({ nickname: '新昵称', avatar: '/avatar.png' })
    expect(res.code).toBe(200)
    expect(res.data.nickname).toBe('新昵称')
    expect(res.data.avatar).toBe('/avatar.png')
    expect(res.data.roles).toEqual(['admin'])
    resetMockUser()
  })

  it('个人中心扩展字段可更新，通知偏好按项合并', async () => {
    resetMockUser()
    const res = await updateUserProfile({
      nickname: '小铭',
      email: 'test@example.com',
      phone: '13900001111',
      bio: '简介',
      securityQuestion: '出生城市',
      notifications: { todo: false },
    })
    expect(res.data.email).toBe('test@example.com')
    expect(res.data.phone).toBe('13900001111')
    expect(res.data.bio).toBe('简介')
    expect(res.data.securityQuestion).toBe('出生城市')
    expect(res.data.notifications).toEqual({ account: true, system: true, todo: false })
    resetMockUser()
  })

  it('安全日志分页返回详情与总数', async () => {
    const res = await getSecurityLogs({ page: 1, pageSize: 10 })
    expect(res.code).toBe(200)
    expect(res.data.total).toBe(2)
    expect(res.data.list[0]?.detail).toBe('账户登录')
  })

  it('修改密码校验旧密码与新密码长度', async () => {
    const failed = await changeUserPassword({ oldPassword: '', newPassword: '123456' })
    expect(failed.code).not.toBe(200)
    const short = await changeUserPassword({ oldPassword: 'old', newPassword: '123' })
    expect(short.code).not.toBe(200)
    const ok = await changeUserPassword({ oldPassword: 'old', newPassword: 'new-pass' })
    expect(ok.code).toBe(200)
    expect(ok.data).toBeNull()
  })
})
