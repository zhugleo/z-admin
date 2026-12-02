/**
 * ReText 类型契约：纯展示文本组件的 Props。
 * 颜色语义走三层令牌 CSS 变量（--admin-color-*），不硬编码色值。
 */

/** 文本语义类型（映射到令牌色变量） */
export type TextType = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** ReText Props */
export interface ReTextProps {
  /** 文本内容（默认插槽缺省时展示） */
  text?: string
  /** 语义类型（决定文字颜色令牌） */
  type?: TextType
  /** 字号（数字为 px，字符串原样透传） */
  size?: number | string
  /** 渲染标签名（默认 span） */
  tag?: string
  /** 截断：true 单行省略；数字为多行 line-clamp */
  truncated?: boolean | number
  /** 是否加粗 */
  bold?: boolean
  /** 是否斜体 */
  italic?: boolean
  /** 是否标记高亮背景 */
  mark?: boolean
}
