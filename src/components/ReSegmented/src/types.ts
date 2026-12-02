/**
 * ReSegmented 类型契约：分段控制器（纯展示实现，不依赖 UI 库）。
 */

/** 单个选项 */
export interface SegmentedOption {
  /** 展示文案 */
  label: string
  /** 选项值（唯一） */
  value: string | number
  /** 是否禁用 */
  disabled?: boolean
}

/** 选项入参：支持简写字符串/数字或完整对象 */
export type SegmentedOptionInput = string | number | SegmentedOption

/** 尺寸 */
export type SegmentedSize = 'small' | 'default' | 'large'

/** ReSegmented Props */
export interface ReSegmentedProps {
  /** 当前选中值，支持 v-model */
  modelValue: string | number
  /** 选项列表 */
  options: SegmentedOptionInput[]
  /** 是否整体禁用 */
  disabled?: boolean
  /** 是否撑满父容器宽度 */
  block?: boolean
  /** 尺寸 */
  size?: SegmentedSize
}
