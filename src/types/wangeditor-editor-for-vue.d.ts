/**
 * @wangeditor/editor-for-vue 类型声明补丁。
 * 该包 package.json 的 exports 未提供 types 条件，TS（moduleResolution: bundler）
 * 无法解析其 dist/src/index.d.ts 自带类型，触发 TS7016 隐式 any。
 * 此处按官方类型自建最小契约，仅覆盖 RichEditor 组件用到的 Editor / Toolbar。
 */
declare module '@wangeditor/editor-for-vue' {
  /** 编辑器主体组件 */
  export const Editor: import('vue').DefineComponent<{
    /** 编辑器模式（default / simple） */
    mode?: string
    /** 编辑器默认配置（placeholder / maxLength 等） */
    defaultConfig?: Partial<import('@wangeditor/editor').IEditorConfig>
    /** 默认 HTML 内容 */
    defaultHtml?: string
    /** 绑定 HTML 内容（v-model） */
    modelValue?: string
  }>

  /** 工具栏组件 */
  export const Toolbar: import('vue').DefineComponent<{
    /** 关联的 editor 实例（由 onCreated 事件回填的 shallowRef） */
    editor?: import('@wangeditor/editor').IDomEditor | null
    /** 工具栏模式（default / simple） */
    mode?: string
    /** 工具栏默认配置（excludeKeys / insertKeys / toolbarKeys） */
    defaultConfig?: Partial<import('@wangeditor/editor').IToolbarConfig>
  }>
}
