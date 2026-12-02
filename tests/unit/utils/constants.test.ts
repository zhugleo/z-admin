import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REQUEST_TIMEOUT,
  REFRESH_TOKEN_URL,
  REQUEST_WHITELIST,
  RESULT_CODE,
  STORAGE_NAMESPACE,
  SUPER_PERMISSION_CODE,
} from '@/utils/http/constants'

describe('请求层运行时常量契约', () => {
  it('业务状态码与 ResultCode 枚举同值', () => {
    expect(RESULT_CODE.SUCCESS).toBe(200)
    expect(RESULT_CODE.UNAUTHORIZED).toBe(401)
    expect(RESULT_CODE.FORBIDDEN).toBe(403)
    expect(RESULT_CODE.BIZ_ERROR).toBe(1000)
  })

  it('免 token 白名单包含登录与刷新', () => {
    expect(REQUEST_WHITELIST).toContain('/auth/login')
    expect(REQUEST_WHITELIST).toContain(REFRESH_TOKEN_URL)
  })

  it('超管码为三段星号字面量', () => {
    expect(SUPER_PERMISSION_CODE).toBe('*:*:*')
  })

  it('默认超时与存储命名空间已定义', () => {
    expect(DEFAULT_REQUEST_TIMEOUT).toBeGreaterThan(0)
    expect(STORAGE_NAMESPACE).toBe('z-admin')
  })
})
