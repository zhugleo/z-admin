/**
 * 动态路由接口
 *
 * 返回契约：getAsyncRoutes(): Promise<ApiResponse<RouteVO[]>>
 * 权限层从 ApiResponse.data 取路由数组。
 */
import type { ApiResponse, RouteVO } from '@/types/api'
import { http } from '@/utils/http'
import { USE_MOCK } from '@/utils/http/constants'
import { mockGetAsyncRoutes } from '../../mock/routes'

/** 获取后端下发的动态路由 */
export function getAsyncRoutes(): Promise<ApiResponse<RouteVO[]>> {
  return USE_MOCK
    ? mockGetAsyncRoutes()
    : http.request<ApiResponse<RouteVO[]>>('get', '/get-async-routes')
}
