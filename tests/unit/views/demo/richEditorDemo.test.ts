/**
 * RichEditor 演示页测试：三种用法（default / simple / readonly）渲染、
 * 工具栏配置透传、内容高度、change 提示与 v-model 回填。
 *
 * wangEditor 在 jsdom 下无法真实初始化，只桩掉第三方 Editor/Toolbar，
 * 演示页自身的脚本逻辑（模式、配置、回写）仍真实执行。
 */
import { describe, expect, it, vi } from 'vitest'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { Message, Switch } from 'view-ui-plus'
import RichEditorDemo from '@/views/demo/rich-editor-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

vi.mock('@wangeditor/editor-for-vue', async () => {
  const { defineComponent: def, h } = await import('vue')
  const EditorStub = def({
    name: 'Editor',
    props: {
      modelValue: { type: String, default: '' },
      mode: { type: String, default: 'default' },
      defaultConfig: { type: Object, default: () => ({}) },
    },
    emits: ['update:modelValue', 'onCreated', 'onChange'],
    setup() {
      return () => h('div', { class: 'editor-stub' })
    },
  })
  const ToolbarStub = def({
    name: 'Toolbar',
    props: {
      editor: { type: Object, default: null },
      mode: { type: String, default: 'default' },
      defaultConfig: { type: Object, default: () => ({}) },
    },
    setup() {
      return () => h('div', { class: 'toolbar-stub' })
    },
  })
  return { Editor: EditorStub, Toolbar: ToolbarStub }
})

describe('demo · RichEditor 示例页', () => {
  it('编辑模式渲染三个编辑器（default / simple / readonly）', async () => {
    const { wrapper } = await mountWithPlugins(RichEditorDemo)

    expect(wrapper.findAll('.rich-editor')).toHaveLength(3)
    expect(wrapper.text()).toContain('编辑模式（default 全量工具栏）')
    expect(wrapper.text()).toContain('编辑模式（simple 简洁工具栏，隐藏视频/附件）')
    expect(wrapper.text()).toContain('仅渲染模式（readonly）')
    // 初始 html 同步展示在页面底部
    expect(wrapper.text()).toContain('z-admin</strong> 富文本编辑器示例')
  })

  it('工具栏配置与 mode 透传给 Toolbar / Editor', async () => {
    const { wrapper } = await mountWithPlugins(RichEditorDemo)

    const toolbars = wrapper.findAllComponents(Toolbar)
    expect(toolbars).toHaveLength(3)
    expect(toolbars[0].props('defaultConfig')).toEqual({ excludeKeys: ['group-video'] })
    expect(toolbars[1].props('defaultConfig')).toEqual({
      excludeKeys: ['group-video', 'uploadAttachment'],
    })
    expect(toolbars[1].props('mode')).toBe('simple')

    // simple 模式透传 height=260 与自定义 placeholder
    const editors = wrapper.findAllComponents(Editor)
    expect(editors[1].props('defaultConfig')).toMatchObject({
      placeholder: '请输入公告内容...',
    })
    expect(wrapper.findAll('.rich-editor__content')[1].attributes('style')).toContain(
      'height: 260px',
    )
  })

  it('编辑器 change 事件触发「内容已更新」提示', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(RichEditorDemo)

    const firstEditor = wrapper.findAllComponents(Editor)[0]
    firstEditor.vm.$emit('onChange', { getHtml: () => '<p>新内容</p>' })
    await Promise.resolve()

    expect(success).toHaveBeenCalledWith('内容已更新')
    success.mockRestore()
  })

  it('编辑器 update:modelValue 回写到演示页 html（三个编辑器共用同一 model）', async () => {
    const { wrapper } = await mountWithPlugins(RichEditorDemo)
    const editors = wrapper.findAllComponents(Editor)

    editors[0].vm.$emit('update:modelValue', '<p>第一处修改</p>')
    editors[1].vm.$emit('update:modelValue', '<p>第二处修改</p>')
    editors[2].vm.$emit('update:modelValue', '<p>第三处修改</p>')
    await Promise.resolve()

    expect(wrapper.text()).toContain('第三处修改')
    expect(wrapper.findAllComponents(Editor)[1].props('modelValue')).toBe('<p>第三处修改</p>')
  })

  it('切换只读开关：第三块进入只读渲染分支', async () => {
    const { wrapper } = await mountWithPlugins(RichEditorDemo)

    expect(wrapper.find('.rich-editor__readonly').exists()).toBe(false)

    wrapper.findComponent(Switch).vm.$emit('update:modelValue', true)
    await Promise.resolve()

    const readonly = wrapper.find('.rich-editor__readonly')
    expect(readonly.exists()).toBe(true)
    expect(readonly.html()).toContain('z-admin')
  })
})
