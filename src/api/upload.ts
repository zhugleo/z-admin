/**
 * 文件上传接口
 *
 * 为 Upload 组件提供联调契约：uploadFile(file, onProgress) → ApiResponse<UploadResult>。
 * 生产环境走 FormData + onUploadProgress 桥接进度回调；
 * 非生产环境走本地 Mock（签名与返回类型严格一致）。
 */
import type { ApiResponse, UploadResult } from '@/types/api'
import { http } from '@/utils/http'
import { USE_MOCK } from '@/utils/http/constants'
import { mockUploadFile } from '../../mock/upload'

/** 上传单个文件，onProgress 回调进度百分比（0-100） */
export function uploadFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ApiResponse<UploadResult>> {
  if (USE_MOCK) return mockUploadFile(file, onProgress)

  const form = new FormData()
  form.append('file', file)
  return http.post<ApiResponse<UploadResult>, FormData>('/file/upload', form, {
    onUploadProgress: event => {
      if (!onProgress || !event.total) return
      onProgress(Math.round((event.loaded / event.total) * 100))
    },
  })
}
