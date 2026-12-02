/**
 * RichEditor 类型契约：富文本编辑器（wangEditor 5 二次封装）的对外 Props 与实例。
 * 仅依赖 @wangeditor/editor 的类型，不引入 vue / view-ui-plus 类型（ADR 0004 §3）。
 */
import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor'

/** 工具栏模式（透传 wangEditor 的 default / simple 两档菜单） */
export type RichEditorMode = 'default' | 'simple'

/** RichEditor Props */
export interface RichEditorProps {
  /** HTML 内容（v-model 双向绑定） */
  modelValue?: string
  /** 仅渲染模式：true 时直接渲染 HTML，不加载编辑器与工具栏 */
  readonly?: boolean
  /** 工具栏模式（default 全量菜单 / simple 简洁菜单） */
  mode?: RichEditorMode
  /** 工具栏配置（透传 wangEditor toolbar 的 excludeKeys / insertKeys / toolbarKeys） */
  toolbarConfig?: Partial<IToolbarConfig>
  /** 编辑器配置（透传 wangEditor editor 的 placeholder / maxLength 等；生命周期回调请用事件） */
  editorConfig?: Partial<IEditorConfig>
  /** 编辑区高度（数字为 px，字符串原样透传） */
  height?: number | string
  /** 占位符（默认 '请输入内容...'，editorConfig.placeholder 优先） */
  placeholder?: string
  /** 禁用编辑（保留工具栏展示，通过 editor.disable() 实现） */
  disabled?: boolean
}

/** RichEditor 暴露实例（defineExpose 的命令式 API） */
export interface RichEditorInstance {
  /** 获取 wangEditor 实例（未创建或仅渲染模式返回 null） */
  getEditor: () => IDomEditor | null
  /** 清空内容 */
  clear: () => void
  /** 获取纯文本内容 */
  getText: () => string
  /** 聚焦编辑器 */
  focus: () => void
}
