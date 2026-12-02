import { withInstall } from '@/components/shared/withInstall'
import Barcode from './src/barcode.vue'

/** Barcode：条形码组件（格式 / 样式定制 + 导出下载） */
export const BarcodeComponent = withInstall(Barcode, 'Barcode')
export default BarcodeComponent

export type { BarcodeProps, BarcodeInstance, BarcodeFormat } from './src/types'
