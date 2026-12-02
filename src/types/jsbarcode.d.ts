/**
 * jsbarcode 模块类型声明。
 * jsbarcode 官方未发布 @types，此处自建最小契约（字段对齐 3.12.x README）。
 * 仅覆盖 Barcode 组件用到的渲染入口与选项。
 */
declare module 'jsbarcode' {
  /** JsBarcode 渲染选项 */
  export interface Options {
    /** 条形码格式（如 CODE128 / EAN13 / UPC） */
    format?: string
    /** 单条宽度（px） */
    width?: number
    /** 条码高度（px） */
    height?: number
    /** 是否显示数字 */
    displayValue?: boolean
    /** 线条颜色 */
    lineColor?: string
    /** 背景色 */
    background?: string
    /** 字体族 */
    font?: string
    /** 字体样式（CSS font 简写，如 'bold italic'） */
    fontOptions?: string
    /** 字号 */
    fontSize?: number
    /** 文字对齐 */
    textAlign?: string
    /** 文字位置 */
    textPosition?: string
    /** 文字与条码间距 */
    textMargin?: number
    /** 四边等距外边距 */
    margin?: number
    /** 上边距 */
    marginTop?: number
    /** 下边距 */
    marginBottom?: number
    /** 左边距 */
    marginLeft?: number
    /** 右边距 */
    marginRight?: number
  }

  /**
   * 将条形码渲染进指定 SVG 或 Canvas 元素。
   * @param element 目标 SVG / Canvas DOM 元素
   * @param text 条形码内容
   * @param options 渲染选项
   */
  function JsBarcode(element: Element | null, text?: string, options?: Options): void

  export default JsBarcode
}
