/**
 * 用户接口
 *
 * 非生产环境走本地 Mock，生产环境经 HttpClient 请求真实后端；
 * 两种分支的返回类型严格一致：ApiResponse<T>。
 */
import type { ApiResponse, PageResult } from '@/types/api'
import type { AuthResult } from '@/utils/http/types'
import { http } from '@/utils/http'
import { USE_MOCK } from '@/utils/http/constants'
import * as mock from '../../mock/user'

/** 登录入参 */
export interface LoginParams {
  username: string
  password: string
}

/** 站内通知偏好 */
export interface NotificationPreferences {
  account: boolean
  system: boolean
  todo: boolean
}

/** 登录用户信息 */
export interface UserInfo {
  avatar: string
  username: string
  nickname: string
  roles: string[]
  permissions: string[]
  /** 以下为个人中心资料字段，旧账号可能没有，读取时按默认值补齐 */
  email?: string
  phone?: string
  bio?: string
  securityQuestion?: string
  securityAnswer?: string
  notifications?: NotificationPreferences
}

/** 安全日志条目 */
export interface SecurityLogVO {
  detail: string
  ip: string
  location: string
  os: string
  browser: string
  time: string
}

/** 安全日志分页入参 */
export interface SecurityLogQuery {
  page: number
  pageSize: number
}

/** 刷新令牌入参 */
export interface RefreshTokenParams {
  refreshToken: string
}

/** 个人资料修改入参（角色与权限不可由用户改写） */
export interface UpdateProfileParams {
  nickname?: string
  avatar?: string
  email?: string
  phone?: string
  bio?: string
  securityQuestion?: string
  securityAnswer?: string
  notifications?: NotificationPreferences
}

/** 修改密码入参 */
export interface ChangePasswordParams {
  oldPassword: string
  newPassword: string
}

/** 登录 */
export function login(params: LoginParams): Promise<ApiResponse<AuthResult>> {
  return USE_MOCK
    ? mock.mockLogin(params)
    : http.post<ApiResponse<AuthResult>, LoginParams>('/auth/login', params)
}

/** 刷新令牌 */
export function refreshToken(params: RefreshTokenParams): Promise<ApiResponse<AuthResult>> {
  return USE_MOCK
    ? mock.mockRefreshToken()
    : http.post<ApiResponse<AuthResult>, RefreshTokenParams>('/auth/refresh', params)
}

/** 获取当前登录用户信息 */
export function getUserInfo(): Promise<ApiResponse<UserInfo>> {
  return USE_MOCK ? mock.mockGetUserInfo() : http.get<ApiResponse<UserInfo>>('/user/info')
}

/** 退出登录 */
export function logout(): Promise<ApiResponse<null>> {
  return USE_MOCK ? mock.mockLogout() : http.post<ApiResponse<null>>('/auth/logout')
}

/** 修改个人资料，返回更新后的完整用户信息 */
export function updateUserProfile(payload: UpdateProfileParams): Promise<ApiResponse<UserInfo>> {
  return USE_MOCK
    ? mock.mockUpdateUserProfile(payload)
    : http.put<ApiResponse<UserInfo>, UpdateProfileParams>('/user/profile', payload)
}

/** 修改登录密码 */
export function changeUserPassword(payload: ChangePasswordParams): Promise<ApiResponse<null>> {
  return USE_MOCK
    ? mock.mockChangeUserPassword(payload)
    : http.put<ApiResponse<null>, ChangePasswordParams>('/user/password', payload)
}

/** 查询登录安全日志（分页） */
export function getSecurityLogs(
  query: SecurityLogQuery,
): Promise<ApiResponse<PageResult<SecurityLogVO>>> {
  return USE_MOCK
    ? mock.mockGetSecurityLogs(query)
    : http.get<ApiResponse<PageResult<SecurityLogVO>>, SecurityLogQuery>(
        '/user/security-logs',
        query,
      )
}
