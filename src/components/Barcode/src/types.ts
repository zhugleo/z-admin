/**
 * Barcode 类型契约：条形码组件的 Props 与暴露实例。
 * 纯 TS 类型，不引入 vue / view-ui-plus 类型。
 */

/** 条形码格式（jsbarcode 支持的常见格式） */
export type BarcodeFormat =
  | 'CODE128'
  | 'CODE39'
  | 'CODE93'
  | 'EAN13'
  | 'EAN8'
  | 'UPC'
  | 'ITF14'
  | 'ITF'
  | 'MSI'
  | 'pharmacode'
  | 'codabar'

/** Barcode Props */
export interface BarcodeProps {
  /** 条形码内容字符串 */
  value?: string
  /** 条形码格式，默认 'CODE128' */
  format?: BarcodeFormat
  /** 单条宽度（px），默认 2 */
  width?: number
  /** 条码高度（px），默认 100 */
  height?: number
  /** 是否显示数字，默认 true */
  displayValue?: boolean
  /** 线条颜色，默认 '#000000' */
  lineColor?: string
  /** 背景色，默认 '#ffffff' */
  background?: string
  /** 字体族，默认 'monospace' */
  font?: string
  /** 字体样式（CSS font 简写，如 'bold italic'），默认 '' */
  fontOptions?: string
  /** 字号，默认 20 */
  fontSize?: number
  /** 文字对齐，默认 'center' */
  textAlign?: string
  /** 文字与条码间距（px），默认 2 */
  textMargin?: number
  /** 四边等距外边距（px），默认 10 */
  margin?: number
}

/** Barcode 暴露实例（defineExpose 契约） */
export interface BarcodeInstance {
  /** 返回当前条形码 SVG dataURL */
  toDataURL: () => string
  /** 触发浏览器下载当前条形码 SVG */
  download: (filename?: string) => void
}
