/**
 * ProForm 组件私有类型（对外经 index.ts 导出）。
 * schema 字段定义等公共契约在 src/types/components.ts（ProFormSchema 等）。
 */
import type { FormModel } from '@/components/shared/useFormState'
import type { ProFormSchema } from '@/types/components'

/** ProForm Props 契约（docs/guide/contract.md §2.3，inline/submitText 为查询场景扩展） */
export interface ProFormProps {
  /** 表单字段 schema */
  schema: ProFormSchema[]
  /** 表单模型，支持 v-model */
  modelValue?: FormModel
  /** 标签宽度 */
  labelWidth?: number | string
  /** 标签位置：left 同行（默认）或 top 置于控件上方 */
  labelPosition?: 'left' | 'top'
  /** 全局栅格列宽（iView 24 栅格） */
  span?: number
  /** 非行内模式：把 action 槽放进字段 Row 的最后一列（查询区用） */
  actionInRow?: boolean
  /** action 槽所在 Col 的栅格数 */
  actionSpan?: number
  /** action 槽所在 Col 的偏移栅格数 */
  actionOffset?: number
  /** 隐藏必填星号 */
  hideRequiredMark?: boolean
  /** 全局禁用 */
  disabled?: boolean
  /** 提交按钮 loading */
  loading?: boolean
  /** 行内模式（查询表单场景） */
  inline?: boolean
  /** 提交按钮文案 */
  submitText?: string
  /** 重置按钮文案 */
  resetText?: string
  /** 是否显示默认操作区（提交/重置按钮），插槽 action 存在时忽略 */
  hideAction?: boolean
}

/** 校验后的提交载荷 */
export type ProFormPayload = Record<string, unknown>

/** ProForm 暴露给父组件的命令式 API（docs/guide/contract.md §5.2） */
export interface ProFormInstance {
  /** 触发表单校验，通过返回 true */
  validate: () => Promise<boolean>
  /** 重置字段 */
  resetFields: () => void
  /** 外部设置字段值 */
  setFieldsValue: (values: Record<string, unknown>) => void
  /** 获取字段值 */
  getFieldsValue: () => Record<string, unknown>
}
