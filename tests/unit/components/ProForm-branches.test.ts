/**
 * ProForm 补充分支：字段缺 label / options 时的兜底文案、custom 字段走插槽、
 * modelValue 传 null 时的空对象兜底，以及 Form.validate 返回 undefined 时按「通过」处理。
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { Cascader, DatePicker, Form, FormItem, Radio, Select, TimePicker } from 'view-ui-plus'
import ProForm from '@/components/ProForm'
import type { ProFormSchema } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

interface ProFormVM {
  submit: () => Promise<void>
  validate: () => Promise<boolean>
}

/** 无 label / 无 options 的 schema：覆盖 placeholder 与 option 列表的兜底分支 */
const bareSchema: ProFormSchema[] = [
  { field: 'plain' },
  { field: 'skill', component: 'select' },
  { field: 'region', component: 'cascader' },
  { field: 'day', component: 'datePicker' },
  { field: 'time', component: 'timePicker' },
  { field: 'level', component: 'radio' },
  { field: 'custom', component: 'custom' },
]

describe('ProForm / 补充分支', () => {
  it('字段缺 label 与 options 时按空文案与空列表渲染', async () => {
    const { wrapper } = await mountWithPlugins(ProForm, {
      props: { schema: bareSchema, modelValue: {} },
      slots: { 'form-custom': { template: '<span class="custom-slot">自定义</span>' } },
    })

    expect(wrapper.findComponent(Select).props('placeholder')).toBe('请选择')
    expect(wrapper.findComponent(Cascader).props('data')).toEqual([])
    expect(wrapper.findComponent(DatePicker).props('placeholder')).toBe('请选择')
    expect(wrapper.findComponent(TimePicker).props('placeholder')).toBe('请选择')
    expect(wrapper.findAllComponents(Radio)).toHaveLength(0)
    expect(wrapper.find('.custom-slot').exists()).toBe(true)
    expect(wrapper.findAllComponents(FormItem)).toHaveLength(bareSchema.length)
  })

  it('modelValue 传 null 时按空对象兜底', async () => {
    const { wrapper } = await mountWithPlugins(ProForm, {
      props: { schema: [{ field: 'name', label: '名称' }], modelValue: null },
    })

    await wrapper.setProps({ modelValue: { name: '有值' } })
    await flushPromises()
    expect(wrapper.findComponent(Form).exists()).toBe(true)

    await wrapper.setProps({ modelValue: null })
    await flushPromises()
    // null 只用于触发空对象兜底比较，不主动清空已填内容
    expect(wrapper.findComponent(Form).exists()).toBe(true)
    expect(wrapper.find('input').element.value).toBe('有值')
  })

  it('Form.validate 返回 undefined 时提交与校验都按通过处理', async () => {
    const FormStub = defineComponent({
      name: 'ProFormValidateStub',
      setup(_props, { slots, expose }) {
        expose({ validate: () => Promise.resolve(undefined) })
        return () => h('form', {}, slots.default?.())
      },
    })

    const FormItemStub = defineComponent({
      name: 'FormItem',
      setup(_props, { slots }) {
        return () => h('div', { class: 'form-item-stub' }, slots.default?.())
      },
    })

    const { wrapper } = await mountWithPlugins(ProForm, {
      props: { schema: [{ field: 'name', label: '名称' }], modelValue: { name: 'x' } },
      stubs: { Form: FormStub, FormItem: FormItemStub },
    })
    const vm = wrapper.vm as unknown as ProFormVM

    await expect(vm.validate()).resolves.toBe(true)
    await expect(vm.submit()).resolves.toBeUndefined()
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })
})
