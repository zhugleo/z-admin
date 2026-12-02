/**
 * 认证与权限工具（base 层）
 *
 * 本文件承担两类职责：
 * 1. token / 用户信息的本地存取（js-cookie + storage），供 data 层的 store 与请求层消费；
 * 2. matchPermissionCodes 纯匹配引擎（P1 契约冻结于此路径），供 usePermission 判定消费。
 *
 * ADR 0004 R1：本文件零 store / router / api 依赖。token 工具只做存储读写，
 * 用户信息结构用本地 TokenInfo 描述，不 import api/user（避免 base 依赖 business）。
 */
import Cookies from 'js-cookie'
import { SUPER_PERMISSION_CODE, TOKEN_KEY, USER_KEY } from './http/constants'
import { storageLocal } from './storage'
import type { AuthCodes } from '@/types/permission'

export { SUPER_PERMISSION_CODE }

/** 本地存储的令牌 + 用户信息完整结构 */
export interface TokenInfo {
  accessToken: string
  refreshToken: string
  expires: number
  avatar?: string
  username?: string
  nickname?: string
  roles?: string[]
  permissions?: string[]
  email?: string
  phone?: string
  bio?: string
  securityQuestion?: string
  securityAnswer?: string
  notifications?: {
    account: boolean
    system: boolean
    todo: boolean
  }
}

/** 多标签页标记 key（浏览器完全关闭后 cookie 自动销毁） */
export const MULTIPLE_TABS_KEY = 'z-admin-multiple-tabs'

/**
 * 读取 token（accessToken 优先取 cookie，无则回退 localStorage 用户信息）。
 * 返回 null 表示未登录。
 */
export function getToken(): TokenInfo | null {
  const fromCookie = Cookies.get(TOKEN_KEY)
  if (fromCookie) {
    try {
      return JSON.parse(fromCookie) as TokenInfo
    } catch {
      // cookie 脏数据：清理后回退本地存储
    }
  }
  return storageLocal.getItem<TokenInfo>(USER_KEY)
}

/** 写入 token 与用户信息（cookie 存令牌，localStorage 存完整信息） */
export function setToken(info: TokenInfo): void {
  const { accessToken, refreshToken, expires } = info
  Cookies.set(TOKEN_KEY, JSON.stringify({ accessToken, refreshToken, expires }))
  storageLocal.setItem(USER_KEY, info)
}

/** 清除登录态（退出登录 / 401 无感刷新失败） */
export function removeToken(): void {
  Cookies.remove(TOKEN_KEY)
  Cookies.remove(MULTIPLE_TABS_KEY)
  storageLocal.removeItem(USER_KEY)
}

/** 从本地存储读取用户信息（user store 初始化用） */
export function getUserInfoFromStorage(): TokenInfo | null {
  return storageLocal.getItem<TokenInfo>(USER_KEY)
}

/** 把用户信息写入本地存储（user store 的 setUserInfo 用） */
export function setUserInfoToStorage(info: TokenInfo): void {
  storageLocal.setItem(USER_KEY, info)
}

/**
 * 判断权限源是否包含超管码。
 * @param source 权限码集合（用户 permissions 或路由 meta.auths）
 */
export function isSuperPermission(source: readonly string[] | undefined): boolean {
  return !!source && source.includes(SUPER_PERMISSION_CODE)
}

/**
 * 纯匹配引擎：判断所需权限码 codes 是否被权限源 source 覆盖。
 *
 * 规则（四态 + 通配，见 docs/permission/contract.md §6）：
 * 1. codes 为空（"" / []）→ false（无声明即不授权）
 * 2. source 含 "*:*:*" → true（超管放行）
 * 3. source 为空 / 缺失 → false
 * 4. codes 为单值 string → source.includes(code)
 * 5. codes 为数组 string[] → 全部命中（AND 语义）
 */
export function matchPermissionCodes(
  codes: AuthCodes,
  source: readonly string[] | undefined,
): boolean {
  if (!codes) return false
  if (isSuperPermission(source)) return true
  if (!source || source.length === 0) return false

  if (typeof codes === 'string') {
    return codes.length > 0 && source.includes(codes)
  }
  if (codes.length === 0) return false
  return codes.every(code => source.includes(code))
}
