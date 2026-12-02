/**
 * ReDialog 补充分支：Modal 内部 v-model 回写（update:modelValue）透传到父组件。
 */
import { describe, expect, it } from 'vitest'
import { Modal } from 'view-ui-plus'
import ReDialog from '@/components/ReDialog'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('ReDialog / v-model 回写', () => {
  it('Modal 内部触发 update:modelValue：透传为组件 update:modelValue', async () => {
    const { wrapper } = await mountWithPlugins(ReDialog, { props: { modelValue: true } })
    wrapper.findComponent(Modal).vm.$emit('update:modelValue', false)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('handleOk / handleCancel 均通过 visible setter 回写关闭', async () => {
    const opened = await mountWithPlugins(ReDialog, { props: { modelValue: true } })
    opened.wrapper.findComponent(Modal).vm.$emit('on-ok')
    expect(opened.wrapper.emitted('ok')).toHaveLength(1)
    expect(opened.wrapper.emitted('update:modelValue')?.[0]).toEqual([false])

    const cancel = await mountWithPlugins(ReDialog, { props: { modelValue: true } })
    cancel.wrapper.findComponent(Modal).vm.$emit('on-cancel')
    expect(cancel.wrapper.emitted('cancel')).toHaveLength(1)
    expect(cancel.wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })
})
