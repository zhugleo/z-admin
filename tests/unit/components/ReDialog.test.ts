/**
 * ReDialog 组件测试：Modal props 契约透传 / v-model 显隐 / ok / cancel 闭环 /
 * closeOnOk 拦截关闭 / 默认正文与插槽 / footer 插槽与 hideFooter。
 */
import { describe, expect, it } from 'vitest'
import { Modal } from 'view-ui-plus'
import ReDialog from '@/components/ReDialog'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const SlotContent = { template: '<div data-testid="slot-body">自定义正文</div>' }

async function mountDialog(props: Record<string, unknown> = {}, slots?: Record<string, unknown>) {
  return mountWithPlugins(ReDialog, { props, slots: slots as never })
}

describe('ReDialog 组件', () => {
  it('props 契约透传给 view-ui-plus Modal（title/width/fullscreen/maskClosable/closable/okText/cancelText）', async () => {
    const { wrapper } = await mountDialog({
      modelValue: true,
      title: '新增用户',
      width: 720,
      fullscreen: true,
      maskClosable: false,
      closable: false,
      okText: '保存',
      cancelText: '返回',
    })
    const modal = wrapper.findComponent(Modal)
    expect(modal.props('title')).toBe('新增用户')
    expect(modal.props('width')).toBe(720)
    expect(modal.props('fullscreen')).toBe(true)
    expect(modal.props('maskClosable')).toBe(false)
    expect(modal.props('closable')).toBe(false)
    expect(modal.props('okText')).toBe('保存')
    expect(modal.props('cancelText')).toBe('返回')
  })

  it('modelValue 同步到 Modal 显隐（v-model 读取方向）', async () => {
    const closed = await mountDialog({ modelValue: false })
    expect(closed.wrapper.findComponent(Modal).props('modelValue')).toBe(false)

    const opened = await mountDialog({ modelValue: true })
    expect(opened.wrapper.findComponent(Modal).props('modelValue')).toBe(true)
  })

  it('无插槽时渲染 content 默认正文', async () => {
    const { wrapper } = await mountDialog({ modelValue: true, content: '确认删除该记录？' })
    // Modal transfer 弹层挂载在 document.body，须经 body 查询
    expect(wrapper.findComponent(Modal).exists()).toBe(true)
    expect(document.body.querySelector('.re-dialog__content')?.textContent).toBe('确认删除该记录？')
  })

  it('默认插槽优先于 content', async () => {
    const { wrapper } = await mountDialog(
      { modelValue: true, content: '默认正文' },
      { default: SlotContent },
    )
    expect(wrapper.findComponent(Modal).exists()).toBe(true)
    expect(document.body.querySelector('[data-testid="slot-body"]')).toBeTruthy()
    expect(document.body.querySelector('.re-dialog__content')).toBeNull()
  })

  it('Modal on-ok → emit ok 且 update:modelValue=false（closeOnOk 默认 true）', async () => {
    const { wrapper } = await mountDialog({ modelValue: true })
    wrapper.findComponent(Modal).vm.$emit('on-ok')
    expect(wrapper.emitted('ok')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('closeOnOk=false：ok 事件发出但不自动关闭', async () => {
    const { wrapper } = await mountDialog({ modelValue: true, closeOnOk: false })
    wrapper.findComponent(Modal).vm.$emit('on-ok')
    expect(wrapper.emitted('ok')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('Modal on-cancel → emit cancel 且 update:modelValue=false', async () => {
    const { wrapper } = await mountDialog({ modelValue: true })
    wrapper.findComponent(Modal).vm.$emit('on-cancel')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('hideFooter：footer-hide 透传，footer 插槽不渲染', async () => {
    const { wrapper } = await mountDialog(
      { modelValue: true, hideFooter: true },
      { footer: { template: '<div data-testid="custom-footer">自定义底部</div>' } },
    )
    const modal = wrapper.findComponent(Modal)
    expect(modal.props('footerHide')).toBe(true)
    expect(document.body.querySelector('[data-testid="custom-footer"]')).toBeNull()
  })

  it('未隐藏 footer 时：自定义 footer 插槽渲染', async () => {
    const { wrapper } = await mountDialog(
      { modelValue: true },
      { footer: { template: '<div data-testid="custom-footer">自定义底部</div>' } },
    )
    expect(wrapper.findComponent(Modal).props('footerHide')).toBe(false)
    expect(document.body.querySelector('[data-testid="custom-footer"]')).toBeTruthy()
  })
})
