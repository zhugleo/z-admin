/**
 * 文件上传 Mock 数据
 *
 * 覆盖 Upload 组件上传/进度 联调场景。
 * mock 函数签名与 src/api/upload.ts 完全一致（Mock 与 TS 类型零偏差）。
 */
import type { ApiResponse, UploadResult } from '@/types/api'
import { mockOk } from './index'

/** 自增文件 id */
let nextFileId = 1

/** 重置自增 id（测试隔离用） */
export function resetMockUpload(): void {
  nextFileId = 1
}

/** 模拟上传：分四段推进进度，结束后返回 UploadResult */
export function mockUploadFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ApiResponse<UploadResult>> {
  return new Promise(resolve => {
    let percent = 0
    const timer = setInterval(() => {
      percent = Math.min(percent + 25, 100)
      onProgress?.(percent)
      if (percent < 100) return
      clearInterval(timer)
      const result: UploadResult = {
        fileId: `mock-file-${nextFileId++}`,
        fileName: file.name,
        url: `/mock-upload/${encodeURIComponent(file.name)}`,
        size: file.size,
      }
      resolve(mockOk(result))
    }, 20)
  })
}
