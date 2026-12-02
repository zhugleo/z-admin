/**
 * ReDialog 类型契约：组件式 Props 与命令式 Options。
 * 组件式与命令式共用同一渲染实现，对外仅暴露两套入口。
 */
import type { VNode } from 'vue'

/** 组件式 Props（view-ui-plus Modal 的语义化子集） */
export interface ReDialogProps {
  /** 是否显示对话框，支持 v-model */
  modelValue: boolean
  /** 标题 */
  title?: string
  /** 宽度（px；view-ui-plus Modal 的 width 为 number 类型） */
  width?: number
  /** 是否全屏显示 */
  fullscreen?: boolean
  /** 是否点击遮罩关闭 */
  maskClosable?: boolean
  /** 是否显示右上角关闭按钮 */
  closable?: boolean
  /** 是否隐藏底部按钮（配合 footer 插槽自定义） */
  hideFooter?: boolean
  /** 确认按钮文字 */
  okText?: string
  /** 取消按钮文字 */
  cancelText?: string
  /** 简单文本内容（无插槽时的默认正文） */
  content?: string
  /** 点击确定后是否自动关闭 */
  closeOnOk?: boolean
}

/** 命令式 Options：在 Props 基础上扩展回调与 VNode 内容 */
export interface ReDialogOptions extends Omit<ReDialogProps, 'modelValue' | 'content'> {
  /** 正文内容：字符串或 VNode（VNode 走默认插槽渲染） */
  content?: string | VNode
  /** 确定回调；返回 false 或 Promise<false> 时阻止关闭 */
  onOk?: () => boolean | void | Promise<boolean | void>
  /** 取消回调 */
  onCancel?: () => void
}

/** 命令式对话框句柄 */
export interface ReDialogHandle {
  /** 手动关闭并销毁当前对话框实例 */
  close: () => void
}
