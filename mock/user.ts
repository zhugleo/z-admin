/**
 * 用户接口 Mock 数据
 */
import type { ApiResponse, PageResult } from '@/types/api'
import type { AuthResult } from '@/utils/http/types'
import { mockDelay, mockFail, mockOk } from './index'

/** 登录入参（与 api/user.ts 的 LoginParams 结构兼容） */
export interface MockLoginParams {
  username: string
  password: string
}

/** 站内通知偏好 */
export interface MockNotificationPreferences {
  account: boolean
  system: boolean
  todo: boolean
}

/** 登录用户信息 */
export interface MockUserInfo {
  avatar: string
  username: string
  nickname: string
  roles: string[]
  permissions: string[]
  email: string
  phone: string
  bio: string
  securityQuestion: string
  securityAnswer: string
  notifications: MockNotificationPreferences
}

/** 安全日志条目 */
export interface MockSecurityLog {
  detail: string
  ip: string
  location: string
  os: string
  browser: string
  time: string
}

/** 个人资料可更新字段 */
export interface MockProfilePatch {
  nickname?: string
  avatar?: string
  email?: string
  phone?: string
  bio?: string
  securityQuestion?: string
  securityAnswer?: string
  notifications?: MockNotificationPreferences
}

function defaultProfile(): MockUserInfo {
  return {
    avatar: '',
    username: 'admin',
    nickname: '超级管理员',
    roles: ['admin'],
    permissions: ['*:*:*'],
    email: 'dev@z-admin.cn',
    phone: '15888896789',
    bio: '一个热爱开源的前端工程师',
    securityQuestion: '',
    securityAnswer: '',
    notifications: { account: true, system: true, todo: true },
  }
}

/** 当前登录用户的可变资料（个人中心修改后同步到后续 getUserInfo） */
let mockProfile: MockUserInfo = defaultProfile()

/** 安全日志样例（与时间无关的固定数据，便于界面验收） */
const securityLogs: MockSecurityLog[] = [
  {
    detail: '账户登录',
    ip: '152.14.159.138',
    location: '中国河南省信阳市',
    os: 'macOS',
    browser: 'Chrome',
    time: '2026-11-24 13:56:50',
  },
  {
    detail: '绑定了手机号码',
    ip: '183.116.179.65',
    location: '中国广东省深圳市',
    os: 'Windows',
    browser: 'Firefox',
    time: '2026-11-23 13:56:50',
  },
]

/** 重置 Mock 用户资料（测试隔离用） */
export function resetMockUser(): void {
  mockProfile = defaultProfile()
}

/** 模拟登录：任意非空账号密码均可登录 */
export function mockLogin(_params: MockLoginParams): Promise<ApiResponse<AuthResult>> {
  return mockDelay(
    mockOk({
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
    }),
  )
}

/** 模拟刷新令牌 */
export function mockRefreshToken(): Promise<ApiResponse<AuthResult>> {
  return mockDelay(
    mockOk({
      accessToken: 'mock-access-token-refreshed',
      refreshToken: 'mock-refresh-token-refreshed',
    }),
  )
}

/** 模拟获取用户信息（含角色与按钮权限码） */
export function mockGetUserInfo(): Promise<ApiResponse<MockUserInfo>> {
  return mockDelay(
    mockOk({
      ...mockProfile,
      roles: [...mockProfile.roles],
      permissions: [...mockProfile.permissions],
      notifications: { ...mockProfile.notifications },
    }),
  )
}

/** 模拟退出登录 */
export function mockLogout(): Promise<ApiResponse<null>> {
  return mockDelay(mockOk(null))
}

/**
 * 模拟修改个人资料。
 * 角色/权限与登录账号不在 patch 白名单内，调用方无法借这个接口提权。
 */
export function mockUpdateUserProfile(
  payload: MockProfilePatch,
): Promise<ApiResponse<MockUserInfo>> {
  mockProfile = {
    ...mockProfile,
    ...(payload.nickname !== undefined ? { nickname: payload.nickname } : {}),
    ...(payload.avatar !== undefined ? { avatar: payload.avatar } : {}),
    ...(payload.email !== undefined ? { email: payload.email } : {}),
    ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
    ...(payload.bio !== undefined ? { bio: payload.bio } : {}),
    ...(payload.securityQuestion !== undefined
      ? { securityQuestion: payload.securityQuestion }
      : {}),
    ...(payload.securityAnswer !== undefined ? { securityAnswer: payload.securityAnswer } : {}),
    ...(payload.notifications !== undefined
      ? { notifications: { ...mockProfile.notifications, ...payload.notifications } }
      : {}),
  }
  return mockDelay(
    mockOk({
      ...mockProfile,
      roles: [...mockProfile.roles],
      permissions: [...mockProfile.permissions],
      notifications: { ...mockProfile.notifications },
    }),
  )
}

/**
 * 模拟修改密码：Mock 登录不校验旧密码，这里只要求旧密码非空、新密码至少 6 位。
 * 真实后端接入后由服务端做旧密码比对，前端契约保持不变。
 */
export function mockChangeUserPassword(payload: {
  oldPassword: string
  newPassword: string
}): Promise<ApiResponse<null>> {
  if (!payload.oldPassword) return mockDelay(mockFail(null, '请输入当前密码'))
  if (payload.newPassword.length < 6) return mockDelay(mockFail(null, '新密码至少 6 位'))
  return mockDelay(mockOk(null))
}

/** 模拟分页查询安全日志 */
export function mockGetSecurityLogs(query: {
  page: number
  pageSize: number
}): Promise<ApiResponse<PageResult<MockSecurityLog>>> {
  const start = (query.page - 1) * query.pageSize
  return mockDelay(
    mockOk({
      list: securityLogs.slice(start, start + query.pageSize),
      total: securityLogs.length,
    }),
  )
}
