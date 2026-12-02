/**
 * ReTableToolbar 组件私有类型（对外经 index.ts 导出）。
 */
import type { TableColumn, TableToolbarOptions } from '@/types/components'

/** 密度档位（映射 iView Table size） */
export type TableDensity = 'small' | 'default' | 'large'

/** ReTableToolbar Props 契约 */
export interface ReTableToolbarProps {
  /** 列定义（ProTable 的业务列，key/type/heading 参与列设置） */
  columns: TableColumn[]
  /** 列配置持久化 localStorage key；缺省不持久化 */
  storageKey?: string
  /** 密度，支持 v-model:size */
  size?: TableDensity
  /** 标题 */
  title?: string
  /** 是否显示工具栏（false 时仅作为内容容器，供 ProTable 关闭工具栏） */
  showToolbar?: boolean
  /** 表格工具项开关，缺省全部开启 */
  options?: TableToolbarOptions
}

/** 列设置持久化快照（localStorage 结构） */
export interface TableBarSnapshot {
  /** 可见列的 key 顺序（完整列序以此推导） */
  order: string[]
  /** 隐藏列 key 集合 */
  hidden: string[]
  /** 密度 */
  size: TableDensity
}

/** ReTableToolbar 暴露给父组件的命令式 API */
export interface ReTableToolbarInstance {
  /** 重置列设置（清空持久化并恢复 props.columns 原始顺序与显隐） */
  resetColumns: () => void
}
