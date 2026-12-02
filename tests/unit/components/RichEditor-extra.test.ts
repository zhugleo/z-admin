/**
 * RichEditor 补充分支：编辑区高度两种入参、disabled 在实例未就绪时的空转、
 * 实例就绪后的 enable/disable 同步，以及暴露方法在未就绪时的兜底返回值。
 */
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { Editor } from '@wangeditor/editor-for-vue'
import RichEditor from '@/components/RichEditor'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@wangeditor/editor-for-vue', async () => {
  const { defineComponent: def, h } = await import('vue')
  return {
    Editor: def({
      name: 'Editor',
      props: {
        modelValue: { type: String, default: '' },
        mode: { type: String, default: 'default' },
        defaultConfig: { type: Object, default: () => ({}) },
      },
      emits: ['update:modelValue', 'onCreated', 'onChange'],
      setup: () => () => h('div', { class: 'editor-stub' }),
    }),
    Toolbar: def({
      name: 'Toolbar',
      props: { editor: { type: Object, default: null } },
      setup: () => () => h('div', { class: 'toolbar-stub' }),
    }),
  }
})

interface RichEditorVM {
  getEditor: () => unknown
  getText: () => string
}

function fakeEditor() {
  return {
    destroy: vi.fn(),
    clear: vi.fn(),
    getText: vi.fn(() => '正文'),
    focus: vi.fn(),
    disable: vi.fn(),
    enable: vi.fn(),
    getHtml: vi.fn(() => '<p>正文</p>'),
  }
}

describe('RichEditor / 补充分支', () => {
  it('数字高度转 px，字符串高度原样透传', async () => {
    const { wrapper } = await mountWithPlugins(RichEditor, { props: { height: 320 } })
    expect(wrapper.find('.rich-editor__content').attributes('style')).toContain('320px')

    await wrapper.setProps({ height: '50vh' })
    expect(wrapper.find('.rich-editor__content').attributes('style')).toContain('50vh')
  })

  it('实例未就绪时 exposed 方法返回兜底值，disabled 变化空转', async () => {
    const { wrapper } = await mountWithPlugins(RichEditor, { props: { disabled: false } })
    const vm = wrapper.vm as unknown as RichEditorVM

    expect(vm.getEditor()).toBeNull()
    expect(vm.getText()).toBe('')

    // 实例尚未创建：watch 直接 return，不应抛错
    await wrapper.setProps({ disabled: true })
    expect(wrapper.find('.editor-stub').exists()).toBe(true)
  })

  it('实例就绪后 disabled 切换同步到编辑器', async () => {
    const editor = fakeEditor()
    const { wrapper } = await mountWithPlugins(RichEditor, { props: { disabled: false } })
    wrapper.findComponent(Editor).vm.$emit('onCreated', editor)
    await nextTick()

    await wrapper.setProps({ disabled: true })
    expect(editor.disable).toHaveBeenCalled()

    await wrapper.setProps({ disabled: false })
    expect(editor.enable).toHaveBeenCalled()
  })
})
