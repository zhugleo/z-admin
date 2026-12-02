/**
 * DetailPage 组件私有类型（对外经 index.ts 导出）。
 */

/** 描述项 render 上下文 */
export interface DetailRenderContext {
  /** 当前字段值（按 field 从 data 取出） */
  value: unknown
  /** 完整数据对象 */
  row: Record<string, unknown>
  /** 描述项索引 */
  index: number
}

/** DetailPage 描述项定义 */
export interface DetailItem {
  /** 字段名，支持 a.b 路径 */
  field: string
  /** 描述项标题 */
  label: string
  /** 栅格占比（iView 24 栅格），默认按 column 自动均分 */
  span?: number
  /** 自定义渲染函数（返回 string / VNode） */
  render?: (ctx: DetailRenderContext) => unknown
  /** 自定义内容插槽名（优先级低于 render） */
  slot?: string
  /** 长文本省略（超出隐藏） */
  ellipsis?: boolean
  /** 省略时 hover 展示完整内容（依赖 ellipsis） */
  tooltip?: boolean
}

/** DetailPage Props 契约 */
export interface DetailPageProps {
  /** 数据对象（描述项按 field 取值） */
  data: Record<string, unknown>
  /** 描述项定义 */
  items: DetailItem[]
  /** 标题 */
  title?: string
  /** 一行几列（1-4），默认 3 */
  column?: number
  /** 列表间距（px），默认 16 */
  gutter?: number
  /** 布局方式，horizontal / vertical，默认 horizontal */
  layout?: 'horizontal' | 'vertical'
  /** 加载中（Spin 包裹） */
  loading?: boolean
  /** 值为空时展示的占位文本，默认 '-' */
  emptyText?: string
}

/** DetailPage 暴露给父组件的命令式 API */
export interface DetailPageInstance {
  /** 取当前数据对象 */
  getData: () => Record<string, unknown>
}
