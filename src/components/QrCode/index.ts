import { withInstall } from '@/components/shared/withInstall'
import QrCode from './src/qr-code.vue'

/** QrCode：二维码组件（生成 / 样式 / logo / 失效遮罩 / 下载） */
export const QrCodeComponent = withInstall(QrCode, 'QrCode')
export default QrCodeComponent

export type { QrCodeProps, QrCodeLevel, QrCodeInstance } from './src/types'
