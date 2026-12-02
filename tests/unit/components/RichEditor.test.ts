/**
 * RichEditor 组件测试：readonly 仅渲染、编辑模式渲染 Editor/Toolbar、
 * mode 透传、modelValue 绑定与 update:modelValue、change/ready、暴露方法、destroy 清理。
 *
 * wangEditor 依赖复杂 DOM，jsdom 下真实加载会报错，故用 vi.mock 桩掉
 * @wangeditor/editor-for-vue 的 Editor / Toolbar，只断言封装层行为。
 */
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import RichEditor from '@/components/RichEditor'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@wangeditor/editor-for-vue', async () => {
  const { defineComponent: def, h: render } = await import('vue')
  const EditorStub = def({
    name: 'Editor',
    props: {
      modelValue: { type: String, default: '' },
      mode: { type: String, default: 'default' },
      defaultConfig: { type: Object, default: () => ({}) },
    },
    emits: ['update:modelValue', 'onCreated', 'onChange'],
    setup() {
      return () => render('div', { class: 'editor-stub' })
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
      return () => render('div', { class: 'toolbar-stub' })
    },
  })
  return { Editor: EditorStub, Toolbar: ToolbarStub }
})

interface FakeEditor {
  destroy: ReturnType<typeof vi.fn>
  clear: ReturnType<typeof vi.fn>
  getText: ReturnType<typeof vi.fn>
  focus: ReturnType<typeof vi.fn>
  disable: ReturnType<typeof vi.fn>
  enable: ReturnType<typeof vi.fn>
  getHtml: ReturnType<typeof vi.fn>
}

interface RichEditorVM {
  getEditor: () => unknown
  clear: () => void
  getText: () => string
  focus: () => void
}

function createFakeEditor(): FakeEditor {
  return {
    destroy: vi.fn(),
    clear: vi.fn(),
    getText: vi.fn(() => '纯文本'),
    focus: vi.fn(),
    disable: vi.fn(),
    enable: vi.fn(),
    getHtml: vi.fn(() => '<p>hello</p>'),
  }
}

async function mountRichEditor(props: Record<string, unknown> = {}) {
  return mountWithPlugins(RichEditor, { props })
}

describe('RichEditor 组件', () => {
  let fakeEditor: FakeEditor

  beforeEach(() => {
    fakeEditor = createFakeEditor()
  })

  it('readonly=true 仅渲染 v-html 内容，不渲染编辑器与工具栏', async () => {
    const { wrapper } = await mountRichEditor({
      readonly: true,
      modelValue: '<p>hello <b>world</b></p>',
    })
    const readonlyEl = wrapper.find('.rich-editor__readonly')
    expect(readonlyEl.exists()).toBe(true)
    expect(readonlyEl.element.innerHTML).toBe('<p>hello <b>world</b></p>')
    expect(wrapper.findAllComponents(Editor)).toHaveLength(0)
    expect(wrapper.findAllComponents(Toolbar)).toHaveLength(0)
  })

  it('readonly=false 渲染 Editor 与 Toolbar', async () => {
    const { wrapper } = await mountRichEditor()
    expect(wrapper.findComponent(Editor).exists()).toBe(true)
    expect(wrapper.findComponent(Toolbar).exists()).toBe(true)
  })

  it('mode 透传给 Editor 与 Toolbar', async () => {
    const { wrapper } = await mountRichEditor({ mode: 'simple' })
    expect(wrapper.findComponent(Editor).props('mode')).toBe('simple')
    expect(wrapper.findComponent(Toolbar).props('mode')).toBe('simple')
  })

  it('modelValue 绑定到 Editor 的 modelValue', async () => {
    const { wrapper } = await mountRichEditor({ modelValue: '<p>hello</p>' })
    expect(wrapper.findComponent(Editor).props('modelValue')).toBe('<p>hello</p>')
  })

  it('Editor 回传 update:modelValue 时向上 emit', async () => {
    const { wrapper } = await mountRichEditor({ modelValue: '<p>hello</p>' })
    wrapper.findComponent(Editor).vm.$emit('update:modelValue', '<p>world</p>')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['<p>world</p>'])
  })

  it('onCreated 记录实例并抛出 ready 事件', async () => {
    const { wrapper } = await mountRichEditor()
    wrapper.findComponent(Editor).vm.$emit('onCreated', fakeEditor)
    await nextTick()
    expect(wrapper.emitted('ready')?.[0]).toEqual([fakeEditor])
    expect((wrapper.vm as unknown as RichEditorVM).getEditor()).toBe(fakeEditor)
  })

  it('onChange 抛出 change 事件并携带 HTML', async () => {
    const { wrapper } = await mountRichEditor()
    wrapper.findComponent(Editor).vm.$emit('onCreated', fakeEditor)
    wrapper.findComponent(Editor).vm.$emit('onChange', fakeEditor)
    await nextTick()
    expect(wrapper.emitted('change')?.[0]).toEqual(['<p>hello</p>'])
  })

  it('暴露 clear / getText / focus 委托给 editor 实例', async () => {
    const { wrapper } = await mountRichEditor()
    wrapper.findComponent(Editor).vm.$emit('onCreated', fakeEditor)
    await nextTick()

    const vm = wrapper.vm as unknown as RichEditorVM
    vm.clear()
    expect(fakeEditor.clear).toHaveBeenCalledTimes(1)

    expect(vm.getText()).toBe('纯文本')

    vm.focus()
    expect(fakeEditor.focus).toHaveBeenCalledTimes(1)
  })

  it('disabled=true 创建后调用 editor.disable()', async () => {
    const { wrapper } = await mountRichEditor({ disabled: true })
    wrapper.findComponent(Editor).vm.$emit('onCreated', fakeEditor)
    await nextTick()
    expect(fakeEditor.disable).toHaveBeenCalledTimes(1)
  })

  it('placeholder 合并进 Editor 的 defaultConfig', async () => {
    const { wrapper } = await mountRichEditor({ placeholder: '自定义占位' })
    const config = wrapper.findComponent(Editor).props('defaultConfig') as { placeholder: string }
    expect(config.placeholder).toBe('自定义占位')
  })

  it('卸载时调用 editor.destroy()', async () => {
    const { wrapper } = await mountRichEditor()
    wrapper.findComponent(Editor).vm.$emit('onCreated', fakeEditor)
    await nextTick()
    wrapper.unmount()
    expect(fakeEditor.destroy).toHaveBeenCalledTimes(1)
  })
})
