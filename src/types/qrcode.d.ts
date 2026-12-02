/**
 * qrcode（^1.5.4）无官方类型声明，这里补充最常用的 API 声明。
 * 只覆盖组件实际用到的方法（toDataURL）与导出形状，保持最小化。
 */

declare module 'qrcode' {
  /** 二维码纠错级别 */
  export type QRCodeErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H'

  /** toDataURL 渲染选项 */
  export interface QRCodeToDataURLOptions {
    /** 二维码版本（1-40），缺省自动 */
    version?: number
    /** 纠错级别 */
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel
    /** 掩码模式，缺省自动 */
    maskPattern?: number
    /** 静区边距（模块数） */
    margin?: number
    /** 单模块像素倍率 */
    scale?: number
    /** 输出宽度（px），缺省按 scale 推导 */
    width?: number
    /** 前景 / 背景色 */
    color?: {
      dark?: string
      light?: string
    }
    /** 输出 MIME 类型 */
    type?: 'image/png' | 'image/jpeg' | 'image/webp'
    /** JPEG/WebP 质量 */
    quality?: number
    /** 底层渲染器选项 */
    rendererOpts?: {
      quality?: number
    }
  }

  /** toCanvas 渲染选项 */
  export interface QRCodeToCanvasOptions {
    version?: number
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel
    maskPattern?: number
    margin?: number
    scale?: number
    width?: number
    color?: {
      dark?: string
      light?: string
    }
  }

  /** toString 渲染选项 */
  export interface QRCodeToStringOptions {
    type?: 'utf8' | 'svg' | 'terminal'
    version?: number
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel
    maskPattern?: number
    margin?: number
    scale?: number
    width?: number
    small?: boolean
    color?: {
      dark?: string
      light?: string
    }
  }

  /** 二维码分段（混合二进制/数字等编码） */
  export interface QRCodeSegment {
    data: string | Uint8Array
    mode?: 'alphanumeric' | 'numeric' | 'byte' | 'kanji'
  }

  type QRCodeText = string | QRCodeSegment[]

  /** 生成 dataURL（Promise 形态） */
  export function toDataURL(text: QRCodeText, options?: QRCodeToDataURLOptions): Promise<string>
  /** 生成 dataURL（回调形态） */
  export function toDataURL(
    text: QRCodeText,
    options: QRCodeToDataURLOptions,
    callback: (error: Error | null, url: string) => void,
  ): void
  export function toDataURL(
    text: QRCodeText,
    callback: (error: Error | null, url: string) => void,
  ): void

  /** 绘制到 canvas */
  export function toCanvas(
    canvas: HTMLCanvasElement,
    text: QRCodeText,
    options?: QRCodeToCanvasOptions,
  ): Promise<void>
  export function toCanvas(
    canvas: HTMLCanvasElement,
    text: QRCodeText,
    callback: (error: Error | null) => void,
  ): void

  /** 生成字符串（utf8 / svg / terminal） */
  export function toString(text: QRCodeText, options?: QRCodeToStringOptions): Promise<string>

  const QRCode: {
    create: (
      text: QRCodeText,
      options?: {
        version?: number
        errorCorrectionLevel?: QRCodeErrorCorrectionLevel
        maskPattern?: number
        toSJISFunc?: (codePoint: string) => number
      },
    ) => unknown
    toDataURL: typeof toDataURL
    toCanvas: typeof toCanvas
    toString: typeof toString
  }

  export default QRCode
}
