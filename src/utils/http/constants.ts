/**
 * 请求层运行时常量
 *
 * `src/types/api.d.ts` 中的 `ResultCode` 只提供编译期契约（.d.ts 无运行时实现），
 * 这里提供同值的运行时常量对象，供拦截器判断业务状态码。
 * 修改枚举值时必须同步此文件。
 */

/** 与 ResultCode 枚举值一一对应的运行时常量 */
export const RESULT_CODE = {
  SUCCESS: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  INTERNAL_SERVER_ERROR: 500,
  BIZ_ERROR: 1000,
} as const

/** 无需携带 token 的请求路径白名单（登录、刷新令牌） */
export const REQUEST_WHITELIST: readonly string[] = ['/auth/login', '/auth/refresh']

/** 刷新令牌接口地址 */
export const REFRESH_TOKEN_URL = '/auth/refresh'

/** 默认请求超时（毫秒） */
export const DEFAULT_REQUEST_TIMEOUT = 15_000

/** 是否启用本地 Mock（非生产环境启用，便于无后端跑通骨架） */
export const USE_MOCK = import.meta.env.VITE_ENV_NAME !== 'production'

/** 超管权限码字面量（与权限契约一致：三段星号、无空格） */
export const SUPER_PERMISSION_CODE = '*:*:*' as const

/** 本地存储 key（含 cookie） */
export const TOKEN_KEY = 'z-admin-token'
export const USER_KEY = 'z-admin-user-info'
export const MULTIPLE_TABS_KEY = 'z-admin-multiple-tabs'

/** 本地存储命名空间前缀 */
export const STORAGE_NAMESPACE = 'z-admin'
