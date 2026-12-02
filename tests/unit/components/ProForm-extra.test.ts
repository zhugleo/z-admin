/**
 * ProForm 补充分支：各控件 update:model-value 回写、inline 模式的控件回写与
 * tooltip 表头、嵌套路径中途为空的取值保护、外部 modelValue 回灌去重。
 */
import { describe, expect, it, vi } from 'vitest'
import {
  Cascader,
  CheckboxGroup,
  DatePicker,
  Input,
  InputNumber,
  RadioGroup,
  Rate,
  Select,
  Slider,
  Switch,
  TimePicker,
} from 'view-ui-plus'
import ProForm from '@/components/ProForm'
import DictSelect from '@/components/DictSelect'
import ReUpload from '@/components/Upload'
import type { ProFormSchema } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

interface ProFormExposed {
  validate: () => Promise<boolean>
  resetFields: () => void
  setFieldsValue: (values: Record<string, unknown>) => void
  getFieldsValue: () => Record<string, unknown>
}

async function mountForm(props: Record<string, unknown> = {}) {
  return mountWithPlugins(ProForm, { props })
}

async function lastModel(wrapper: { emitted: (name: string) => unknown[][] | undefined }) {
  const events = wrapper.emitted('update:modelValue')
  return events?.[events.length - 1]?.[0] as Record<string, unknown> | undefined
}

/** 逐控件驱动 update:modelValue，返回最后一次 v-model 值 */
async function emitControlUpdate(
  wrapper: Awaited<ReturnType<typeof mountForm>>['wrapper'],
  component: { vm: { $emit: (event: string, ...args: unknown[]) => void } },
  value: unknown,
) {
  component.vm.$emit('update:modelValue', value)
  await Promise.resolve()
  return lastModel(wrapper)
}

describe('ProForm / 各控件值回写', () => {
  it('textarea / inputNumber / select / radio / checkbox / switch / slider / rate 回写 v-model', async () => {
    const schema: ProFormSchema[] = [
      { field: 'desc', label: '描述', component: 'textarea' },
      { field: 'age', label: '年龄', component: 'inputNumber' },
      { field: 'status', label: '状态', component: 'select', options: [{ value: 1, label: '上' }] },
      { field: 'kind', label: '类型', component: 'radio', options: [{ value: 'a', label: '甲' }] },
      {
        field: 'tags',
        label: '标签',
        component: 'checkbox',
        options: [{ value: 'x', label: 'X' }],
      },
      { field: 'enabled', label: '开关', component: 'switch' },
      { field: 'level', label: '等级', component: 'slider' },
      { field: 'score', label: '评分', component: 'rate' },
    ]
    const { wrapper } = await mountForm({ schema })

    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Input), '多行文本')).toEqual({
      desc: '多行文本',
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(InputNumber), 18)).toMatchObject({
      age: 18,
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Select), 1)).toMatchObject({
      status: 1,
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(RadioGroup), 'a')).toMatchObject({
      kind: 'a',
    })
    expect(
      await emitControlUpdate(wrapper, wrapper.findComponent(CheckboxGroup), ['x']),
    ).toMatchObject({ tags: ['x'] })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Switch), true)).toMatchObject({
      enabled: true,
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Slider), 60)).toMatchObject({
      level: 60,
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Rate), 4)).toMatchObject({
      score: 4,
    })
  })

  it('datePicker / dateRange / timePicker / timeRange / cascader / dictSelect / upload 回写 v-model', async () => {
    const schema: ProFormSchema[] = [
      { field: 'd1', label: '日期', component: 'datePicker' },
      { field: 'd2', label: '日期区间', component: 'dateRange' },
      { field: 't1', label: '时间', component: 'timePicker' },
      { field: 't2', label: '时间区间', component: 'timeRange' },
      {
        field: 'c1',
        label: '级联',
        component: 'cascader',
        options: [{ value: 'z1', label: '华东' }],
      },
      { field: 'dict', label: '字典', component: 'dictSelect', dictCode: 'sys_status' },
      { field: 'files', label: '附件', component: 'upload' },
    ]
    const { wrapper } = await mountForm({ schema })

    const dates = wrapper.findAllComponents(DatePicker)
    expect(await emitControlUpdate(wrapper, dates[0], '2026-01-01')).toMatchObject({
      d1: expect.any(Date),
    })
    expect(await emitControlUpdate(wrapper, dates[1], ['2026-01-01', '2026-01-02'])).toMatchObject({
      d2: [expect.any(Date), expect.any(Date)],
    })

    const times = wrapper.findAllComponents(TimePicker)
    expect(await emitControlUpdate(wrapper, times[0], '09:30')).toMatchObject({ t1: '09:30' })
    expect(await emitControlUpdate(wrapper, times[1], ['09:30', '18:00'])).toMatchObject({
      t2: ['09:30', '18:00'],
    })

    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Cascader), ['z1'])).toMatchObject(
      {
        c1: ['z1'],
      },
    )
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(DictSelect), '1')).toMatchObject({
      dict: '1',
    })
    expect(
      await emitControlUpdate(wrapper, wrapper.findComponent(ReUpload), ['http://a/1.png']),
    ).toMatchObject({ files: ['http://a/1.png'] })
  })

  it('label 具名插槽：自定义 label 内容替换默认文本', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountWithPlugins(ProForm, {
      props: { schema },
      slots: {
        'label-name':
          '<template #label-name="{ field }"><i class="custom-label">{{ field }}</i></template>',
      },
    })
    expect(wrapper.find('.custom-label').text()).toBe('name')
  })
})

describe('ProForm / inline 模式补充', () => {
  it('inline 控件回写：select / dictSelect / datePicker / dateRange / inputNumber', async () => {
    const schema: ProFormSchema[] = [
      { field: 'status', label: '状态', component: 'select', options: [{ value: 1, label: '上' }] },
      { field: 'dict', label: '字典', component: 'dictSelect', dictCode: 'sys_status' },
      { field: 'd1', label: '日期', component: 'datePicker' },
      { field: 'd2', label: '区间', component: 'dateRange' },
      { field: 'num', label: '数量', component: 'inputNumber' },
    ]
    const { wrapper } = await mountForm({ schema, inline: true })

    expect(await emitControlUpdate(wrapper, wrapper.findComponent(Select), 1)).toMatchObject({
      status: 1,
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(DictSelect), '0')).toMatchObject({
      dict: '0',
    })

    const dates = wrapper.findAllComponents(DatePicker)
    expect(await emitControlUpdate(wrapper, dates[0], '2026-02-02')).toMatchObject({
      d1: expect.any(Date),
    })
    expect(await emitControlUpdate(wrapper, dates[1], ['2026-02-01', '2026-02-03'])).toMatchObject({
      d2: [expect.any(Date), expect.any(Date)],
    })
    expect(await emitControlUpdate(wrapper, wrapper.findComponent(InputNumber), 3)).toMatchObject({
      num: 3,
    })
  })

  it('inline + tooltip：渲染提示图标', async () => {
    const schema: ProFormSchema[] = [{ field: 'keyword', label: '关键字', tooltip: '支持模糊匹配' }]
    const { wrapper } = await mountForm({ schema, inline: true })
    expect(wrapper.find('.re-pro-form__tooltip').exists()).toBe(true)
  })

  it('inline + hideAction：不渲染默认操作按钮', async () => {
    const schema: ProFormSchema[] = [{ field: 'keyword', label: '关键字' }]
    const { wrapper } = await mountForm({ schema, inline: true, hideAction: true })
    expect(wrapper.findAll('button')).toHaveLength(0)
  })
})

describe('ProForm / 取值与回灌边界', () => {
  it('嵌套路径父级为 null 时提交不报错，值为 undefined', async () => {
    const schema: ProFormSchema[] = [{ field: 'dept.name', label: '部门' }]
    const { wrapper } = await mountForm({ schema })
    const api = wrapper.vm as unknown as ProFormExposed
    api.setFieldsValue({ dept: null })
    await Promise.resolve()

    const submitBtn = wrapper.findAll('button').find(b => b.text() === '提交')
    await submitBtn!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('submit')).toHaveLength(1))
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ 'dept.name': undefined }])
  })

  it('外部 modelValue 无变化时不重复回灌（getFieldsValue 保持稳定）', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema, modelValue: { name: '同名' } })
    const api = wrapper.vm as unknown as ProFormExposed
    await wrapper.setProps({ modelValue: { name: '同名' } })
    await Promise.resolve()
    expect(api.getFieldsValue()).toEqual({ name: '同名' })
  })

  it('hidden 字段不参与提交 payload', async () => {
    const schema: ProFormSchema[] = [
      { field: 'name', label: '名称' },
      { field: 'secret', label: '隐藏', hidden: true },
    ]
    const { wrapper } = await mountForm({ schema, modelValue: { name: 'A', secret: 'B' } })
    const submitBtn = wrapper.findAll('button').find(b => b.text() === '提交')
    await submitBtn!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('submit')).toHaveLength(1))
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ name: 'A' }])
  })
})
