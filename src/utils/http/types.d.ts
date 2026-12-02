/**
 * 请求层类型细化
 *
 * 复用 `src/types/api.d.ts` 的核心契约，在此补充请求实例的方法签名、
 * 认证与上传等传输层专用类型。基础类型（HttpClientRequestConfig /
 * HttpClientResponse / HttpClientError / RequestMethods）统一在 api.d.ts 定义，
 * 此处重新导出，便于请求层从单一入口导入。
 */
import type { AxiosRequestConfig } from 'axios'
import type { RequestMethods, HttpClientRequestConfig } from '../../types/api'

export type {
  RequestMethods,
  HttpClientRequestConfig,
  HttpClientResponse,
  HttpClientError,
} from '../../types/api'

/** 登录接口返回的令牌信息（用于写入 DataInfo 与 user store） */
export interface AuthResult {
  /** 访问令牌 */
  accessToken: string
  /** 刷新令牌 */
  refreshToken: string
}

/** 文件上传接口返回结果（带 token 的 uploadFile 消费） */
export interface UploadResult {
  /** 可访问的文件地址 */
  url: string
  /** 服务端文件名 */
  fileName?: string
  /** 文件字节大小 */
  size?: number
}

/**
 * 请求实例契约
 *
 * `request` 为底层泛型方法，`get/post/put/delete` 为其语义化封装。
 *
 * @example
 * ```ts
 * http.request<ApiResponse<RouteVO[]>>("get", "/get-async-routes");
 * http.post<ApiResponse<void>, LoginParams>("/login", params);
 * ```
 */
export default class HttpClient {
  /** 通用请求方法 */
  request<T>(
    method: RequestMethods,
    url: string,
    param?: AxiosRequestConfig,
    axiosConfig?: HttpClientRequestConfig,
  ): Promise<T>

  /** GET 请求 */
  get<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T>

  /** POST 请求 */
  post<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T>

  /** PUT 请求 */
  put<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T>

  /** DELETE 请求 */
  delete<T, P = unknown>(url: string, params?: P, config?: HttpClientRequestConfig): Promise<T>
}
