import { beforeEach, describe, expect, it } from 'vitest'
import Cookies from 'js-cookie'
import {
  getToken,
  getUserInfoFromStorage,
  isSuperPermission,
  matchPermissionCodes,
  MULTIPLE_TABS_KEY,
  removeToken,
  setToken,
  setUserInfoToStorage,
  SUPER_PERMISSION_CODE,
} from '@/utils/auth'
import { TOKEN_KEY } from '@/utils/http/constants'
import type { TokenInfo } from '@/utils/auth'

function makeInfo(overrides: Partial<TokenInfo> = {}): TokenInfo {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expires: Date.now() + 86_400_000,
    ...overrides,
  }
}

describe('matchPermissionCodes 权限匹配引擎', () => {
  it('空入参（空串 / 空数组）返回 false', () => {
    expect(matchPermissionCodes('', ['a'])).toBe(false)
    expect(matchPermissionCodes([], ['a'])).toBe(false)
  })

  it('数据源为空或未定义返回 false', () => {
    expect(matchPermissionCodes('a', [])).toBe(false)
    expect(matchPermissionCodes('a', undefined)).toBe(false)
  })

  it('数据源含超管码时任意入参均放行', () => {
    expect(matchPermissionCodes('anything', ['*:*:*'])).toBe(true)
    expect(matchPermissionCodes(['a', 'b'], ['*:*:*'])).toBe(true)
  })

  it('单值命中与未命中', () => {
    expect(matchPermissionCodes('a', ['a', 'b'])).toBe(true)
    expect(matchPermissionCodes('c', ['a', 'b'])).toBe(false)
  })

  it('数组按 AND 语义：全命中 true，部分命中 false', () => {
    expect(matchPermissionCodes(['a', 'b'], ['a', 'b', 'c'])).toBe(true)
    expect(matchPermissionCodes(['a', 'c'], ['a', 'b'])).toBe(false)
  })

  it('数组含空字符串返回 false', () => {
    expect(matchPermissionCodes(['a', ''], ['a', 'b'])).toBe(false)
  })
})

describe('isSuperPermission 超管识别', () => {
  it('含超管码时返回 true', () => {
    expect(isSuperPermission(['*:*:*'])).toBe(true)
    expect(isSuperPermission(['a', '*:*:*'])).toBe(true)
  })

  it('无超管码或空值时返回 false', () => {
    expect(isSuperPermission(['a'])).toBe(false)
    expect(isSuperPermission([])).toBe(false)
    expect(isSuperPermission(undefined)).toBe(false)
  })

  it('超管码字面量与常量一致', () => {
    expect(SUPER_PERMISSION_CODE).toBe('*:*:*')
  })
})

describe('token 存取', () => {
  beforeEach(() => {
    Cookies.remove(TOKEN_KEY)
    Cookies.remove(MULTIPLE_TABS_KEY)
    localStorage.clear()
  })

  it('setToken 后 getToken 可读回令牌三要素', () => {
    const info = makeInfo()
    setToken(info)
    expect(getToken()).toEqual({
      accessToken: info.accessToken,
      refreshToken: info.refreshToken,
      expires: info.expires,
    })
  })

  it('removeToken 清除 cookie、多标签标记与本地存储', () => {
    setToken(makeInfo())
    Cookies.set(MULTIPLE_TABS_KEY, 'true')
    removeToken()
    expect(getToken()).toBeNull()
    expect(Cookies.get(MULTIPLE_TABS_KEY)).toBeUndefined()
  })

  it('Cookie 为非法 JSON 时回退读取本地存储', () => {
    const info = makeInfo({ username: 'admin' })
    setUserInfoToStorage(info)
    Cookies.set(TOKEN_KEY, 'not-json')
    expect(getToken()).toEqual(info)
  })

  it('Cookie 与本地存储均无数据时返回 null', () => {
    expect(getToken()).toBeNull()
  })

  it('expires 为任意时间戳均可写入 Cookie', () => {
    setToken(makeInfo({ expires: Date.now() - 86_400_000 }))
    expect(Cookies.get(TOKEN_KEY)).toBeTruthy()
  })
})

describe('本地用户信息缓存', () => {
  beforeEach(() => localStorage.clear())

  it('setUserInfoToStorage 与 getUserInfoFromStorage 往返', () => {
    const info = makeInfo({ username: 'admin', roles: ['admin'] })
    setUserInfoToStorage(info)
    expect(getUserInfoFromStorage()).toEqual(info)
  })

  it('未写入时返回 null', () => {
    expect(getUserInfoFromStorage()).toBeNull()
  })
})

describe('多标签标记常量', () => {
  it('key 与存储常量一致', () => {
    expect(MULTIPLE_TABS_KEY).toBe('z-admin-multiple-tabs')
  })
})
