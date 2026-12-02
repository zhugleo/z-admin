/**
 * Mock 公共工具
 *
 * 提供统一响应包装与可控延迟，所有 mock 接口严格实现 ApiResponse<T> 契约。
 */
import type { ApiResponse } from '@/types/api'
import { RESULT_CODE } from '@/utils/http/constants'

/** 模拟网络延迟 */
export function mockDelay<T>(data: T, ms = 180): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms))
}

/** 包装为成功响应 */
export function mockOk<T>(data: T, message = 'success'): ApiResponse<T> {
  return { code: RESULT_CODE.SUCCESS, message, data }
}

/** 包装为失败响应（用于模拟业务错误分支） */
export function mockFail<T>(
  data: T,
  message: string,
  code = RESULT_CODE.BIZ_ERROR,
): ApiResponse<T> {
  return { code, message, data }
}
