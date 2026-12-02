<script setup lang="ts">
/**
 * RichEditor：基于 wangEditor 5 二次封装的富文本编辑器。
 * - 编辑模式：渲染 <Toolbar> + <Editor>，支持工具栏定制与 v-model；
 * - 仅渲染模式（readonly）：直接 v-html 渲染 HTML，不加载编辑器。
 * 选型结论见 docs/components/RichEditor.md。
 */
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import type { CSSProperties } from 'vue'
import type { IDomEditor } from '@wangeditor/editor'
import type { RichEditorProps } from './types'

defineOptions({ name: 'RichEditor' })

const props = withDefaults(defineProps<RichEditorProps>(), {
  modelValue: '',
  readonly: false,
  mode: 'default',
  toolbarConfig: () => ({}),
  editorConfig: () => ({}),
  height: 320,
  placeholder: '请输入内容...',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [html: string]
  ready: [editor: IDomEditor]
  change: [html: string]
}>()

/** wangEditor 实例（onCreated 时记录，供 Toolbar 与 expose 使用） */
const editorRef = shallowRef<IDomEditor>()

/** 合并编辑器配置：占位符兜底，用户 editorConfig 优先级更高 */
const mergedEditorConfig = computed<Partial<NonNullable<RichEditorProps['editorConfig']>>>(() => ({
  placeholder: props.placeholder,
  ...props.editorConfig,
}))

/** 编辑区高度：数字转 px，字符串原样透传 */
const contentStyle = computed<CSSProperties>(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}))

/** 编辑器创建完成：记录实例、应用 disabled、抛出 ready */
function handleCreated(editor: IDomEditor): void {
  editorRef.value = editor
  if (props.disabled) editor.disable()
  emit('ready', editor)
}

/** 内容变化：透出 change（携带 HTML） */
function handleChange(editor: IDomEditor): void {
  emit('change', editor.getHtml())
}

/** 编辑器 v-model 回传 */
function handleUpdateModelValue(html: string): void {
  emit('update:modelValue', html)
}

/** 外部切换 disabled 时同步 enable / disable */
watch(
  () => props.disabled,
  disabled => {
    const editor = editorRef.value
    if (editor == null) return
    if (disabled) editor.disable()
    else editor.enable()
  },
)

onBeforeUnmount(() => {
  const editor = editorRef.value
  if (editor == null) return
  editor.destroy()
})

defineExpose({
  getEditor: (): IDomEditor | null => editorRef.value ?? null,
  clear: (): void => {
    editorRef.value?.clear()
  },
  getText: (): string => editorRef.value?.getText() ?? '',
  focus: (): void => {
    editorRef.value?.focus()
  },
})
</script>

<template>
  <div class="rich-editor">
    <!--
      仅渲染模式：直接渲染 HTML 内容，不出现工具栏与编辑器。
      内容安全由上层保证（wangEditor 编辑态自带 XSS 过滤，此处为只读回显，请勿渲染不可信 HTML）。
    -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="readonly" class="rich-editor__readonly" v-html="modelValue" />

    <!-- 编辑模式：工具栏 + 编辑器 -->
    <div
      v-else
      class="rich-editor__edit border border-border-base rounded-md overflow-hidden bg-bg-container"
    >
      <div class="rich-editor__toolbar border-b border-border-light">
        <Toolbar :editor="editorRef" :default-config="toolbarConfig" :mode="mode" />
      </div>
      <div class="rich-editor__content" :style="contentStyle">
        <!--
          wangEditor 的 editor-for-vue 子组件按 camelCase 派发事件
          （onCreated / onChange / update:modelValue），必须用同名 camelCase 监听，
          故局部禁用 vue/v-on-event-hyphenation。
        -->
        <!-- eslint-disable vue/v-on-event-hyphenation -->
        <Editor
          :default-config="mergedEditorConfig"
          :mode="mode"
          :model-value="modelValue"
          @onCreated="handleCreated"
          @onChange="handleChange"
          @update:modelValue="handleUpdateModelValue"
        />
        <!-- eslint-enable vue/v-on-event-hyphenation -->
      </div>
    </div>
  </div>
</template>
