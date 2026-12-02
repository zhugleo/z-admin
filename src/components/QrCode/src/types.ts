/**
 * QrCode 类型契约：二维码组件的 Props 与暴露实例。
 * 纯 TS 类型，不引入 vue / view-ui-plus 类型。
 */

/** 二维码纠错级别（L≈7% / M≈15% / Q≈25% / H≈30%） */
export type QrCodeLevel = 'L' | 'M' | 'Q' | 'H'

/** QrCode Props */
export interface QrCodeProps {
  /** 二维码内容字符串（支持普通文本 / URL） */
  value?: string
  /** 渲染尺寸（px），同时决定生成图与展示尺寸，默认 200 */
  size?: number
  /** 纠错级别，默认 'M' */
  level?: QrCodeLevel
  /** 前景色（模块色），默认 '#000000' */
  fgColor?: string
  /** 背景色，默认 '#ffffff' */
  bgColor?: string
  /** 二维码静区边距（模块数），默认 1 */
  margin?: number
  /** 中间叠加的 logo 图片 URL；不传则不显示 logo */
  logo?: string
  /**
   * logo 尺寸：0 < x <= 1 时按二维码边长占比；x > 1 时按像素边长。
   * 默认 0.2（即二维码边长的 20%）。
   */
  logoSize?: number
  /** logo 圆角（px），默认 4 */
  logoRadius?: number
  /** 是否失效（显示遮罩 + 文案，且不触发 click），默认 false */
  disabled?: boolean
  /** 失效遮罩文案，默认 '已失效' */
  disabledText?: string
}

/** QrCode 暴露实例（defineExpose 契约） */
export interface QrCodeInstance {
  /** 返回当前二维码 dataURL（含 logo 时返回合成后的图片） */
  toDataURL: () => Promise<string>
  /** 触发浏览器下载当前二维码图片 */
  download: (filename?: string) => void
}
