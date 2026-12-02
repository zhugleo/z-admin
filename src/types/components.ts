/**
 * 组件体系跨模块契约类型（纯 TypeScript，禁止引入 vue / view-ui-plus 类型）
 *
 * 依据：ADR 0001 §6、ADR 0004 §3 —— `src/types/**` 为 base 层契约，
 * 必须保持纯净化，UI 库与框架类型只允许出现在 business/views 的实现与 adapter 层。
 *
 * 与 data 成员（src/types/api.d.ts）的分工（team-lead 已裁决，2026-11-20）：
 * - PageResult<T>：唯一契约来源为 data 层 api.d.ts（结构 { list, total }），
 *   本文件通过 import + re-export 单点复用，不再重复定义。
 * - DictItem：展示层视图模型（value / label），由本文件定义并保持独立，支持无 dictCode 的本地静态选项；
 *   data 层 DictVO 是纯后端结构（dictCode / dictLabel / dictValue），两者职责不同，禁止别名混用。
 *   映射由组件 B 在 P3 的 useDictAdapter 完成（签名复用 @/types/api 的 ToDictItem）：
 *     dictValue → value，dictLabel → label，disabled → disabled，dictCode 仅作缓存 key；
 *   data 层 api.d.ts 不导出 DictItem，展示层唯一来源即本文件。
 */

import type { PageResult } from '@/types/api'
export type { PageResult } from '@/types/api'

/** 字典项（展示层视图模型），与后端 DictVO 分属两层，映射关系见文件头。 */
export interface DictItem {
  /** 字典值，提交与回显使用 */
  value: string | number
  /** 字典显示文本 */
  label: string
  /** 是否禁用该选项 */
  disabled?: boolean
  /** 展示色（Tag / Badge 渲染用） */
  color?: string
  /** 级联字典的子级 */
  children?: DictItem[]
  /** 允许后端字典携带额外字段，不丢失原始信息 */
  [key: string]: unknown
}

/** 表格列类型：选择列 / 序号列 / 展开列 / 普通列。 */
export type TableColumnType = 'selection' | 'index' | 'expand' | 'normal'

/** 表格工具项开关（ProTable / ReTableToolbar 共用，缺省视为开启）。 */
export interface TableToolbarOptions {
  /** 刷新 */
  reload?: boolean
  /** 密度 */
  density?: boolean
  /** 列设置 */
  setting?: boolean
  /** 全屏 */
  fullscreen?: boolean
}

/** 列排序方向。 */
export type TableSortOrder = 'asc' | 'desc' | false

/** render 函数接收的上下文（纯数据，不含 VNode 等框架类型，框架类型在 adapter 层补全）。 */
export interface TableRenderContext<T = Record<string, unknown>> {
  /** 当前行数据 */
  row: T
  /** 当前列定义 */
  column: TableColumn<T>
  /** 当前行索引 */
  index: number
}

/**
 * ProTable 列定义。iView Table columns 的超集，额外携带字典、插槽等展示语义。
 * 注意：本类型不含 VNode / Component 等框架类型；render 的具体返回类型在
 * ProTable 内部 adapter 中以类型断言收敛，契约层统一用 unknown 承载。
 */
export interface TableColumn<T = Record<string, unknown>> {
  /** 列类型，默认 normal */
  type?: TableColumnType
  /** 列唯一标识，对应数据字段名；同时决定默认插槽名 cell-{key} */
  key?: string
  /** 列标题 */
  title?: string
  /** 列宽 */
  width?: number | string
  /** 最小列宽 */
  minWidth?: number | string
  /** 对齐方式 */
  align?: 'left' | 'center' | 'right'
  /** 固定列 */
  fixed?: 'left' | 'right' | boolean
  /** 是否可排序；'custom' 表示服务端排序（触发 emit sort-change） */
  sortable?: boolean | 'custom'
  /** 超长省略 */
  ellipsis?: boolean
  /** 省略时 hover 展示完整内容 */
  tooltip?: boolean
  /** 是否显示该列；配合 ReTableToolbar 列显隐 */
  show?: boolean
  /** 该列是否允许在列设置中切换显隐，默认 true */
  hideDisabled?: boolean
  /** 字典编码：DictSelect / 字典渲染自动取数 */
  dictCode?: string
  /** 自定义单元格插槽名；优先级高于默认 cell-{key} */
  slot?: string
  /** 自定义表头插槽名 */
  headerSlot?: string
  /** 自定义渲染函数（纯数据上下文，返回内容由 adapter 解释） */
  render?: (ctx: TableRenderContext<T>) => unknown
  /** 多级表头子列 */
  children?: TableColumn<T>[]
  /** 透传给 view-ui-plus Table column 的原生属性 */
  [key: string]: unknown
}

/** ProForm 支持的控件类型（10+，含自定义）。 */
export type ProFormComponent =
  | 'input'
  | 'textarea'
  | 'inputNumber'
  | 'select'
  | 'dictSelect'
  | 'cascader'
  | 'datePicker'
  | 'dateRange'
  | 'timePicker'
  | 'timeRange'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'slider'
  | 'rate'
  | 'upload'
  | 'custom'

/** 表单校验规则（纯数据描述，具体校验器由 ProForm 内建/注入）。 */
export interface ProFormRule {
  /** 是否必填 */
  required?: boolean
  /** 校验消息 */
  message?: string
  /** 触发方式 */
  trigger?: string | string[]
  /** 正则或自定义校验标识；具体函数在 adapter 层映射，契约层只描述 */
  pattern?: string
  /** 最小 / 最大值（数字、长度） */
  min?: number
  max?: number
  /** 允许透传其他规则字段 */
  [key: string]: unknown
}

/** 动态选项来源：静态字典项，或由表单模型计算的字典项。 */
export type ProFormOptions = DictItem[] | ((formModel: Record<string, unknown>) => DictItem[])

/**
 * ProForm schema 驱动字段定义。
 * 一个字段 = 一个 FormItem（label + 控件 + 校验规则 + 布局）。
 */
export interface ProFormSchema {
  /** 字段名，对应表单模型 key，支持 a.b 路径 */
  field: string
  /** 表单标签 */
  label?: string
  /** 控件类型，默认 input */
  component?: ProFormComponent | string
  /** 透传给控件的 props；可为基于表单模型的函数以实现联动 */
  componentProps?:
    Record<string, unknown> | ((formModel: Record<string, unknown>) => Record<string, unknown>)
  /** 静态/动态选项（select/radio/checkbox/dictSelect/cascader 用） */
  options?: ProFormOptions
  /** 字典编码（dictSelect 用，命中 dictCache） */
  dictCode?: string
  /** 校验规则 */
  rules?: ProFormRule[]
  /** 栅格布局属性（iView Col：span/offset/xs/sm/md/lg/xl/xxl） */
  colProps?: Record<string, unknown>
  /** 是否隐藏；可为基于表单模型的函数以实现条件显示 */
  hidden?: boolean | ((formModel: Record<string, unknown>) => boolean)
  /** 是否禁用；可为基于表单模型的函数 */
  disabled?: boolean | ((formModel: Record<string, unknown>) => boolean)
  /** 控件值到提交 payload 的格式化 */
  formatter?: (value: unknown) => unknown
  /** 自定义渲染插槽名（component='custom' 时用） */
  slot?: string
  /** 字段说明 / tooltip */
  tooltip?: string
  /** 允许透传其他 schema 字段 */
  [key: string]: unknown
}

/** ProTable request 的入参：分页 + 排序 + 查询表单值。 */
export interface TableRequestParams {
  /** 当前页码，从 1 开始 */
  page: number
  /** 每页条数 */
  pageSize: number
  /** 排序字段（服务端排序时透传） */
  sortField?: string
  /** 排序方向 */
  sortOrder?: TableSortOrder
  /** 其余为查询表单字段 */
  [key: string]: unknown
}

/** ProTable 的 request 契约：入参见 TableRequestParams，必须 resolve 为 PageResult<T>。 */
export type TableRequest<T = Record<string, unknown>> = (
  params: TableRequestParams,
) => Promise<PageResult<T>>
