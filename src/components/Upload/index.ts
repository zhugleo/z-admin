/**
 * Upload —— 上传组件（组件 B / T11）。
 *
 * @example
 * ```vue
 * <Upload
 *   v-model="form.avatar"
 *   :request="file => uploadFile(file)"
 *   :format="['jpg', 'png']"
 *   :max-size="2"
 *   :max-count="3"
 *   tip="支持 jpg/png，单文件不超过 2MB"
 * />
 * ```
 */
import { withInstall } from '@/components/shared/withInstall'
import ReUpload from './src/upload.vue'
import type { UploadFileItem, UploadInstance, UploadProps, UploadRequest } from './src/types'

export type { UploadFileItem, UploadInstance, UploadProps, UploadRequest }
export const UploadComponent = withInstall(ReUpload, 'Upload')
export default UploadComponent
