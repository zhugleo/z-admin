/**
 * Upload 组件私有类型（对外经 index.ts 导出）。
 */

/** 单个上传文件（内部文件列表项 / 值模型的对象形态） */
export interface UploadFileItem {
  /** 文件名（未提供时从 URL basename 推导） */
  name?: string
  /** 文件访问地址 */
  url?: string
  /** 文件大小（字节） */
  size?: number
  /** 上传状态 */
  status?: 'finished' | 'uploading' | 'fail'
  /** 上传进度百分比（0-100，仅 uploading 态使用） */
  percent?: number
  /** 原始 File 对象（本次选择还未完成的文件） */
  raw?: File
}

/** 自定义上传函数：由调用方适配 HttpClient，resolve 上传后的文件 URL */
export type UploadRequest = (file: File) => Promise<string>

/** Upload Props 契约 */
export interface UploadProps {
  /** 已上传文件 URL 列表，支持 v-model（删除/上传成功后同步） */
  modelValue?: string[]
  /** 原生上传地址；与 request 二选一，request 优先 */
  action?: string
  /** 自定义上传函数（适配 HttpClient），配置后忽略 action */
  request?: UploadRequest
  /** 接受的文件类型（原生 accept，如 image/png） */
  accept?: string
  /** 允许的文件后缀名（如 ['jpg','png']），校验用 */
  format?: string[]
  /** 单文件大小上限（MB），默认 5 */
  maxSize?: number
  /** 文件数量上限，默认 5 */
  maxCount?: number
  /** 多选 */
  multiple?: boolean
  /** 拖拽上传 */
  drag?: boolean
  /** 禁用 */
  disabled?: boolean
  /** 提示文案 */
  tip?: string
}

/** Upload 暴露给父组件的命令式 API */
export interface UploadInstance {
  /** 清空全部文件（含上传中） */
  clearFiles: () => void
  /** 当前文件列表 */
  fileList: UploadFileItem[]
}
