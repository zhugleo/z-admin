/**
 * ProTable 组件私有类型（对外经 index.ts 导出）。
 * 列定义 / request 契约等公共类型在 src/types/components.ts。
 */
import type {
  PageResult,
  ProFormSchema,
  TableColumn,
  TableRequestParams,
  TableToolbarOptions,
} from '@/types/components'

/** 查询区折叠配置（对齐 Ant Design ProTable 的 search 配置，默认不折叠） */
export interface ProTableSearchConfig {
  /** 是否默认折叠，默认 false */
  defaultCollapsed?: boolean
  /** 折叠后保留的查询字段数，缺省按查询区宽度自动计算（一行） */
  collapsedRows?: number
  /** 每行查询项占用的栅格数，24 表示一行 1 项、12 表示一行 2 项；缺省按实测宽度计算 */
  span?: number
  /** 自动排布时单个查询项的最小宽度，默认 320px */
  minFieldWidth?: number
  /** 折叠按钮是否显示隐藏项数量，默认 true */
  showHiddenNum?: boolean
  /** 查询按钮文案，默认「查询」 */
  searchText?: string
  /** 重置按钮文案，默认「重置」 */
  resetText?: string
  /** 查询表单 label 宽度，默认 auto */
  labelWidth?: number | string
  /** 查询表单 label 位置，默认 top（标签在控件上方） */
  labelPosition?: 'top' | 'left'
}

/**
 * 自定义查询区插槽 props（docs/planning/ProTable搜索区Slot方案.md）。
 * 插槽存在时替代 schema 驱动的 ProForm，但查询状态与请求闭环仍由 ProTable 持有。
 */
export interface ProTableSearchSlotProps {
  /** 当前查询条件；读取字段后由 setField 写回，写入值随 submit 带入请求 */
  model: Record<string, unknown>
  /** 当前折叠态，插槽可自行决定是否渲染展开/收起 */
  collapsed: boolean
  /** 折叠隐藏的字段数；插槽模式下不传 searchSchema 时恒为 0 */
  hiddenFieldCount: number
  /** searchConfig.searchText，默认「查询」 */
  searchText: string
  /** searchConfig.resetText，默认「重置」 */
  resetText: string
  /** 写入单个查询字段 */
  setField: (field: string, value: unknown) => void
  /** 外部注入查询参数（URL / 上级页面），默认立即重新请求 */
  setSearchParams: (params: Record<string, unknown>, autoSearch?: boolean) => void
  /** 用户主动查询：合并参数 → emit search → 回到第 1 页 → 重新请求 */
  submit: (params?: Record<string, unknown>) => Promise<void>
  /** 重置查询条件与分页 → emit reset → 重新请求 */
  reset: () => void
  /** 重新请求数据 */
  reload: (resetPage?: boolean) => Promise<void>
  /** 切换折叠态，不改变查询条件 */
  toggleCollapsed: () => void
}

/** ProTable Props 契约（docs/guide/contract.md §2.2） */
export interface ProTableProps {
  /** 列定义 */
  columns: TableColumn[]
  /** 数据请求函数，须 resolve { list, total }（适配 HttpClient 返回的 PageResult） */
  request: (params: TableRequestParams) => Promise<PageResult>
  /** 查询表单 schema（传给内嵌 ProForm 的 inline 模式） */
  searchSchema?: ProFormSchema[]
  /** 挂载后是否立即请求 */
  immediate?: boolean
  /** 行唯一键 */
  rowKey?: string
  /** 每页条数，默认 10（rules/DESIGN.md §4.5） */
  pageSize?: number
  /** 分页条数选项，默认 [10, 15, 20, 25, 30]（rules/DESIGN.md §4.5） */
  pageSizes?: number[]
  /** 是否显示分页器 */
  showPagination?: boolean
  /** 是否显示工具栏（列设置/密度/刷新/全屏） */
  showToolbar?: boolean
  /** 是否显示多选列 */
  selectable?: boolean
  /** 外部可控 loading */
  loading?: boolean
  /** 表格高度（iView Table height） */
  height?: number | string
  /** 是否显示边框 */
  border?: boolean
  /** 工具栏标题 */
  title?: string
  /** 列配置持久化 key（透传 ReTableToolbar.storageKey） */
  storageKey?: string
  /** 查询区折叠配置，缺省不折叠 */
  searchConfig?: ProTableSearchConfig
  /** 表格工具项开关（刷新/密度/列设置/全屏），缺省全部开启 */
  toolbarOptions?: TableToolbarOptions
  /** 是否显示选择提示条，默认 true（仅 selectable 生效） */
  showSelectionAlert?: boolean
}

/** 服务端排序事件载荷（iView on-sort-change） */
export interface ProTableSortPayload {
  key: string
  order: 'asc' | 'desc' | 'normal'
}

/** ProTable 暴露给父组件的命令式 API（docs/guide/contract.md §5.1） */
export interface ProTableInstance {
  /** 重新请求数据；resetPage=true 时回到第 1 页 */
  reload: (resetPage?: boolean) => Promise<void>
  /** 外部注入查询参数（如 URL / 上级页面带入），autoSearch 默认 true */
  setSearchParams: (params: Record<string, unknown>, autoSearch?: boolean) => void
  /** 获取当前查询表单值 */
  getSearchParams: () => Record<string, unknown>
  /** 清空多选 */
  clearSelection: () => void
  /** 获取当前选中行 */
  getSelection: () => unknown[]
  /** 当前列配置（含显隐状态） */
  columns: TableColumn[]
}
