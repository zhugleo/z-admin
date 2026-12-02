/**
 * HttpClient —— axios 封装
 *
 * 能力：请求/响应拦截、业务码校验、token 无感刷新（isRefreshing 单例 +
 * 等待队列，并发 401 只刷新一次并回放）、取消请求识别、请求/响应回调钩子。
 *
 * 零 any：所有外部数据经类型守卫收窄后再使用。
 */
import axios from 'axios'
import type { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import type {
  ApiResponse,
  HttpClientError,
  HttpClientRequestConfig,
  HttpClientResponse,
  RequestMethods,
} from '@/types/api'
import type { AuthResult } from './types'
import { getToken, removeToken, setToken } from '../auth'
import {
  DEFAULT_REQUEST_TIMEOUT,
  REFRESH_TOKEN_URL,
  REQUEST_WHITELIST,
  RESULT_CODE,
} from './constants'

/** 带重试标记的请求配置（内部扩展，不污染基础契约） */
interface RetryRequestConfig extends HttpClientRequestConfig {
  /** 是否已因 401 重试过，避免死循环 */
  _retry?: boolean
}

/** 等待刷新完成的请求条目 */
interface PendingRequest {
  onToken: (token: string) => void
  onError: (error: unknown) => void
}

/** 刷新令牌后用户信息的默认有效期（7 天） */
const TOKEN_TTL = 7 * 86_400_000

/** 单例刷新标记：并发 401 只触发一次刷新 */
let isRefreshing = false

/** 等待刷新的请求队列 */
let pendingQueue: PendingRequest[] = []

/** 判断响应体是否为统一 ApiResponse 结构 */
function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    'data' in value
  )
}

/** 判断请求路径是否在免 token 白名单内 */
function isWhitelisted(url: string): boolean {
  return REQUEST_WHITELIST.some(path => url.includes(path))
}

/** 刷新成功后放行队列中的请求 */
function flushQueue(token: string): void {
  pendingQueue.forEach(item => item.onToken(token))
  pendingQueue = []
}

/** 刷新失败后拒绝队列中的请求 */
function rejectQueue(error: unknown): void {
  pendingQueue.forEach(item => item.onError(error))
  pendingQueue = []
}

/** 调用刷新接口并写入新 token，返回新 accessToken */
async function refreshAccessToken(): Promise<string> {
  const current = getToken()
  const refreshToken = current?.refreshToken
  if (!refreshToken) throw new Error('刷新令牌缺失，请重新登录')

  const response = await axios.post<ApiResponse<AuthResult>>(
    REFRESH_TOKEN_URL,
    { refreshToken },
    { timeout: DEFAULT_REQUEST_TIMEOUT },
  )
  const payload = response.data
  if (!isApiResponse(payload) || payload.code !== RESULT_CODE.SUCCESS) {
    throw new Error(payload?.message ?? '刷新令牌失败')
  }

  const result = payload.data as AuthResult
  const nextToken: NonNullable<ReturnType<typeof getToken>> = {
    ...current,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    expires: Date.now() + TOKEN_TTL,
  }
  setToken(nextToken)
  return result.accessToken
}

/** axios 实例 */
const service = axios.create({
  baseURL: '',
  timeout: DEFAULT_REQUEST_TIMEOUT,
})

/** 为请求配置写入 Authorization（兼容 headers 可选的配置类型） */
function withAuthHeader(config: AxiosRequestConfig, token: string): void {
  config.headers = {
    ...(config.headers ?? {}),
    Authorization: `Bearer ${token}`,
  } as InternalAxiosRequestConfig['headers']
}

/** 请求拦截：注入 token、执行前置回调 */
service.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const finalConfig = config as RetryRequestConfig
  finalConfig.beforeRequestCallback?.(finalConfig)

  if (!isWhitelisted(config.url ?? '')) {
    const token = getToken()
    if (token?.accessToken) withAuthHeader(config, token.accessToken)
  }
  return config
})

/** 响应拦截：业务码校验、401 无感刷新、取消识别 */
service.interceptors.response.use(
  (response: AxiosResponse<unknown>): AxiosResponse<unknown> => {
    const config = response.config as RetryRequestConfig
    config.beforeResponseCallback?.(response as unknown as HttpClientResponse)

    const payload = response.data
    if (isApiResponse(payload) && payload.code !== RESULT_CODE.SUCCESS) {
      throw new Error(payload.message || '请求失败')
    }
    // 运行时返回的是业务数据；用断言满足 axios 拦截器签名，request<T> 再收窄回 T
    return payload as AxiosResponse<unknown>
  },
  async (error: unknown): Promise<unknown> => {
    if (axios.isCancel(error)) {
      const cancelError = error as HttpClientError
      cancelError.isCancelRequest = true
      return Promise.reject(cancelError)
    }

    const httpError = error as HttpClientError
    const config = httpError.config as RetryRequestConfig | undefined
    const status = httpError.response?.status

    const shouldRefresh =
      status === RESULT_CODE.UNAUTHORIZED &&
      config !== undefined &&
      !isWhitelisted(config.url ?? '') &&
      config._retry !== true

    if (!shouldRefresh || !config) return Promise.reject(httpError)

    if (!isRefreshing) {
      isRefreshing = true
      try {
        const token = await refreshAccessToken()
        flushQueue(token)
        config._retry = true
        withAuthHeader(config, token)
        return await service.request(config)
      } catch (refreshError) {
        removeToken()
        rejectQueue(refreshError)
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return new Promise<unknown>((resolve, reject) => {
      pendingQueue.push({
        onToken: (token: string) => {
          config._retry = true
          withAuthHeader(config, token)
          service.request(config).then(resolve, reject)
        },
        onError: reject,
      })
    })
  },
)

/** HTTP 请求实例契约实现 */
export class HttpClient {
  /** 通用请求 */
  request<T>(
    method: RequestMethods,
    url: string,
    param?: AxiosRequestConfig,
    axiosConfig?: HttpClientRequestConfig,
  ): Promise<T> {
    const config: RetryRequestConfig = {
      ...(axiosConfig ?? {}),
      ...(param ?? {}),
      method,
      url,
    }
    return service.request<T, T>(config) as unknown as Promise<T>
  }

  /** GET */
  get<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T> {
    return this.request<T>('get', url, { params }, config)
  }

  /** POST */
  post<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T> {
    return this.request<T>('post', url, { data: params }, config)
  }

  /** PUT */
  put<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T> {
    return this.request<T>('put', url, { data: params }, config)
  }

  /** DELETE */
  delete<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T> {
    return this.request<T>('delete', url, { params }, config)
  }
}

/** 全局单例（业务接口统一通过它发起请求） */
export const http = new HttpClient()

export default HttpClient
