/**
 * ProForm 组件测试：schema 控件映射 / v-model 与字段读写（含嵌套路径）/
 * 联动（hidden/disabled/options/componentProps 动态）/ 校验与提交 / inline 模式 /
 * expose API。
 *
 * 注意：view-ui-plus Form.validate 以 resolve(false) 表达校验失败（从不 reject），
 * 组件内按返回布尔值判定（lead 已修复 try/catch 不可达问题）。
 */
import { describe, expect, it, vi } from 'vitest'
import {
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Form,
  FormItem,
  Input,
  InputNumber,
  Option,
  Radio,
  Rate,
  Select,
  Slider,
  Switch,
  TimePicker,
} from 'view-ui-plus'
import ProForm from '@/components/ProForm'
import DictSelect from '@/components/DictSelect'
import type { ProFormSchema } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

async function mountForm(props: Record<string, unknown> = {}, slots?: Record<string, unknown>) {
  return mountWithPlugins(ProForm, { props, slots: slots as never })
}

describe('ProForm 组件 - 渲染与控件映射', () => {
  it('默认渲染 input：label / placeholder / 值回显', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema, modelValue: { name: '预填' } })
    expect(wrapper.findComponent(Form).exists()).toBe(true)
    const item = wrapper.findComponent(FormItem)
    expect(item.props('prop')).toBe('name')
    expect(item.props('label')).toBe('名称')
    const input = wrapper.findComponent(Input)
    expect(input.props('placeholder')).toBe('请输入名称')
    expect(input.props('modelValue')).toBe('预填')
  })

  it('textarea / inputNumber 映射对应控件', async () => {
    const schema: ProFormSchema[] = [
      { field: 'desc', label: '描述', component: 'textarea' },
      { field: 'age', label: '年龄', component: 'inputNumber' },
    ]
    const { wrapper } = await mountForm({ schema })
    const items = wrapper.findAllComponents(FormItem)
    expect(items).toHaveLength(2)
    expect(wrapper.findComponent(Input).props('type')).toBe('textarea')
    expect(wrapper.findComponent(InputNumber).exists()).toBe(true)
  })

  it('select 渲染 Option 列表（含禁用项）', async () => {
    const schema: ProFormSchema[] = [
      {
        field: 'status',
        label: '状态',
        component: 'select',
        options: [
          { value: 1, label: '启用' },
          { value: 0, label: '禁用', disabled: true },
        ],
      },
    ]
    const { wrapper } = await mountForm({ schema })
    const select = wrapper.findComponent(Select)
    expect(select.exists()).toBe(true)
    expect(select.props('placeholder')).toBe('请选择状态')
    const options = wrapper.findAllComponents(Option)
    expect(options).toHaveLength(2)
    expect(options[1].props('label')).toBe('禁用')
    expect(options[1].props('disabled')).toBe(true)
  })

  it('dictSelect 的选择类占位文案用「请选择」而非「请输入」', async () => {
    const schema: ProFormSchema[] = [
      { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_status' },
    ]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findComponent(DictSelect).props('placeholder')).toBe('请选择状态')
  })

  it('dictSelect 无 label 时占位文案退化为「请选择」', async () => {
    const schema: ProFormSchema[] = [
      { field: 'dict', component: 'dictSelect', dictCode: 'sys_status' },
    ]
    const normal = await mountForm({ schema })
    expect(normal.wrapper.findComponent(DictSelect).props('placeholder')).toBe('请选择')
    const inline = await mountForm({ schema, inline: true })
    expect(inline.wrapper.findComponent(DictSelect).props('placeholder')).toBe('请选择')
  })

  it('radio / checkbox 渲染选项组', async () => {
    const schema: ProFormSchema[] = [
      {
        field: 'type',
        label: '类型',
        component: 'radio',
        options: [
          { value: 'a', label: '甲' },
          { value: 'b', label: '乙' },
        ],
      },
      {
        field: 'tags',
        label: '标签',
        component: 'checkbox',
        options: [{ value: 'x', label: 'X' }],
      },
    ]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findAllComponents(Radio)).toHaveLength(2)
    expect(wrapper.findComponent(CheckboxGroup).exists()).toBe(true)
    expect(wrapper.findAllComponents(Checkbox)).toHaveLength(1)
  })

  it('datePicker / dateRange / timePicker / timeRange / cascader / switch / slider / rate 映射', async () => {
    const schema: ProFormSchema[] = [
      { field: 'd1', label: '日期', component: 'datePicker' },
      { field: 'd2', label: '日期区间', component: 'dateRange' },
      { field: 't1', label: '时间', component: 'timePicker' },
      { field: 't2', label: '时间区间', component: 'timeRange' },
      {
        field: 'c1',
        label: '级联',
        component: 'cascader',
        options: [{ value: 'z1', label: '华东', children: [] }],
      },
      { field: 's1', label: '开关', component: 'switch' },
      { field: 's2', label: '滑块', component: 'slider' },
      { field: 'r1', label: '评分', component: 'rate' },
    ]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findAllComponents(DatePicker)).toHaveLength(2)
    expect(wrapper.findComponent(DatePicker).props('type')).toBe('date')
    expect(wrapper.findAllComponents(TimePicker)).toHaveLength(2)
    expect(wrapper.findComponent(TimePicker).props('type')).toBe('time')
    expect(wrapper.findComponent(Cascader).props('data')).toEqual([
      { value: 'z1', label: '华东', children: [] },
    ])
    expect(wrapper.findComponent(Switch).exists()).toBe(true)
    expect(wrapper.findComponent(Slider).exists()).toBe(true)
    expect(wrapper.findComponent(Rate).exists()).toBe(true)
  })

  it('component=custom：渲染 form-{field} 具名插槽', async () => {
    const schema: ProFormSchema[] = [{ field: 'extra', label: '扩展', component: 'custom' }]
    const { wrapper } = await mountForm(
      { schema },
      {
        'form-extra':
          '<template #form-extra><b data-testid="custom-field">自定义控件</b></template>',
      },
    )
    expect(wrapper.find('[data-testid="custom-field"]').text()).toBe('自定义控件')
  })

  it('未知 component 回落到 form-{field} 插槽', async () => {
    const schema: ProFormSchema[] = [{ field: 'mystery', label: '未知', component: 'mystery' }]
    const { wrapper } = await mountForm(
      { schema },
      { 'form-mystery': '<template #form-mystery>未知插槽</template>' },
    )
    expect(wrapper.text()).toContain('未知插槽')
  })

  it('tooltip：label 区域渲染提示图标', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称', tooltip: '这是名称字段' }]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.find('.re-pro-form__tooltip').exists()).toBe(true)
  })

  it('colProps / span 栅格布局生效', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称', colProps: { span: 12 } }]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.find('.ivu-col-span-12').exists()).toBe(true)
  })
})

describe('ProForm 组件 - v-model 与字段读写', () => {
  it('控件输入 → setFieldValue → emit update:modelValue', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema })
    wrapper.findComponent(Input).vm.$emit('update:modelValue', '新值')
    await Promise.resolve()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ name: '新值' }])
  })

  it('嵌套路径字段（a.b）读写并同步 v-model', async () => {
    const schema: ProFormSchema[] = [{ field: 'dept.name', label: '部门' }]
    const { wrapper } = await mountForm({ schema })
    wrapper.findComponent(Input).vm.$emit('update:modelValue', '研发中心')
    await Promise.resolve()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ dept: { name: '研发中心' } }])
  })

  it('外部 modelValue 回灌：getFieldsValue 反映最新值', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema, modelValue: { name: '旧值' } })
    await wrapper.setProps({ modelValue: { name: '外部新值' } })
    await Promise.resolve()
    const vm = wrapper.vm as unknown as { getFieldsValue: () => Record<string, unknown> }
    expect(vm.getFieldsValue()).toEqual({ name: '外部新值' })
  })
})

describe('ProForm 组件 - 联动', () => {
  it('hidden=true 字段不渲染 FormItem', async () => {
    const schema: ProFormSchema[] = [
      { field: 'a', label: 'A' },
      { field: 'b', label: 'B', hidden: true },
    ]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findAllComponents(FormItem)).toHaveLength(1)
  })

  it('hidden 函数：随模型变化动态显隐', async () => {
    const schema: ProFormSchema[] = [
      { field: 'type', label: '类型', component: 'select', options: [{ value: 'a', label: '甲' }] },
      {
        field: 'detail',
        label: '明细',
        hidden: (model: Record<string, unknown>) => model.type !== 'a',
      },
    ]
    const { wrapper } = await mountForm({ schema })
    // 初始模型无 type → hidden 为 true → 明细不渲染
    expect(wrapper.findAllComponents(FormItem)).toHaveLength(1)
    // 模拟类型切换为 a → 明细字段出现
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'a')
    await Promise.resolve()
    expect(wrapper.findAllComponents(FormItem)).toHaveLength(2)
  })

  it('全局 disabled：所有控件禁用', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema, disabled: true })
    expect(wrapper.findComponent(Input).props('disabled')).toBe(true)
    expect(wrapper.find('.ivu-input-disabled').exists()).toBe(true)
  })

  it('字段 disabled 函数：按模型值禁用指定控件', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称', disabled: () => true }]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findComponent(Input).props('disabled')).toBe(true)
  })

  it('options 函数：按模型动态生成选项', async () => {
    const schema: ProFormSchema[] = [
      {
        field: 'city',
        label: '城市',
        component: 'select',
        options: (model: Record<string, unknown>) =>
          model.province === 'gd'
            ? [{ value: 'sz', label: '深圳' }]
            : [{ value: 'sh', label: '上海' }],
      },
      {
        field: 'province',
        label: '省份',
        component: 'select',
        options: [{ value: 'gd', label: '广东' }],
      },
    ]
    const { wrapper } = await mountForm({ schema })
    expect(wrapper.findAllComponents(Option).map(o => o.props('label'))).toEqual(['上海', '广东'])
    // 省份切换 → 城市选项重算
    wrapper.findAllComponents(Select)[1].vm.$emit('update:modelValue', 'gd')
    await Promise.resolve()
    expect(wrapper.findAllComponents(Option).map(o => o.props('label'))).toEqual(['深圳', '广东'])
  })

  it('componentProps 函数：透传动态 props', async () => {
    const schema: ProFormSchema[] = [
      {
        field: 'name',
        label: '名称',
        componentProps: () => ({ maxlength: 10, placeholder: '动态占位' }),
      },
    ]
    const { wrapper } = await mountForm({ schema })
    const input = wrapper.findComponent(Input)
    expect(input.props('maxlength')).toBe(10)
    expect(input.props('placeholder')).toBe('动态占位')
  })
})

describe('ProForm 组件 - 提交与操作区', () => {
  it('点击提交按钮：emit submit，payload 按 formatter 格式化', async () => {
    const schema: ProFormSchema[] = [
      { field: 'name', label: '名称' },
      { field: 'amount', label: '金额', formatter: (v: unknown) => Number(v) },
    ]
    const { wrapper } = await mountForm({ schema, modelValue: { name: '订单', amount: '99' } })
    const submitBtn = wrapper.findAll('button').find(b => b.text() === '提交')
    expect(submitBtn).toBeTruthy()
    await submitBtn!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('submit')).toHaveLength(1))
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ name: '订单', amount: 99 }])
  })

  it('必填校验失败：不 emit submit，改发 validate-error', async () => {
    const schema: ProFormSchema[] = [
      { field: 'name', label: '名称', rules: [{ required: true, message: '名称必填' }] },
    ]
    const { wrapper } = await mountForm({ schema, modelValue: { name: '' } })
    const submitBtn = wrapper.findAll('button').find(b => b.text() === '提交')
    await submitBtn!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('validate-error')).toHaveLength(1))
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('hideRequiredMark：Form 不渲染必填星号样式', async () => {
    const schema: ProFormSchema[] = [
      { field: 'name', label: '名称', rules: [{ required: true, message: '必填' }] },
    ]
    const { wrapper } = await mountForm({ schema, hideRequiredMark: true })
    expect(wrapper.findComponent(Form).classes()).toContain('ivu-form-hide-required-mark')
  })

  it('submitText / resetText 自定义按钮文案', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm({ schema, submitText: '保存', resetText: '清空' })
    const texts = wrapper.findAll('button').map(b => b.text())
    expect(texts).toContain('保存')
    expect(texts).toContain('清空')
  })

  it('action 插槽：接收 submit / reset / loading 作用域', async () => {
    const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]
    const { wrapper } = await mountForm(
      { schema, loading: true },
      {
        action:
          '<template #action="{ loading }"><span data-testid="scope-loading">{{ loading }}</span></template>',
      },
    )
    expect(wrapper.find('[data-testid="scope-loading"]').text()).toBe('true')
    // 默认按钮被插槽替换
    expect(wrapper.findAll('button').map(b => b.text())).not.toContain('提交')
  })
})

describe('ProForm 组件 - inline 查询模式', () => {
  const schema: ProFormSchema[] = [
    { field: 'keyword', label: '关键字' },
    { field: 'status', label: '状态', component: 'select', options: [{ value: 1, label: '启用' }] },
  ]

  it('inline 渲染：Form 带 inline 样式，逐项平铺 FormItem', async () => {
    const { wrapper } = await mountForm({ schema, inline: true })
    expect(wrapper.findComponent(Form).classes()).toContain('ivu-form-inline')
    expect(wrapper.findAllComponents(FormItem)).toHaveLength(3) // 2 字段 + 1 操作区
    expect(wrapper.findComponent(Input).props('placeholder')).toBe('请输入关键字')
    expect(wrapper.findComponent(Select).props('placeholder')).toBe('请选择状态')
  })

  it('inline 默认按钮：查询场景文案仍为 submitText/resetText', async () => {
    const { wrapper } = await mountForm({ schema, inline: true, submitText: '查询' })
    const texts = wrapper.findAll('button').map(b => b.text())
    expect(texts).toContain('查询')
    expect(texts).toContain('重置')
  })

  it('inline 点击提交 → submit 事件携带模型值', async () => {
    const { wrapper } = await mountForm({ schema, inline: true, modelValue: { keyword: '手机' } })
    const submitBtn = wrapper.findAll('button').find(b => b.text() === '提交')
    await submitBtn!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('submit')).toHaveLength(1))
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ keyword: '手机', status: undefined }])
  })
})

describe('ProForm 组件 - expose API', () => {
  const schema: ProFormSchema[] = [{ field: 'name', label: '名称' }]

  function exposedOf(wrapper: { vm: unknown }) {
    return wrapper.vm as unknown as {
      validate: () => Promise<boolean>
      resetFields: () => void
      setFieldsValue: (values: Record<string, unknown>) => void
      getFieldsValue: () => Record<string, unknown>
    }
  }

  it('setFieldsValue / getFieldsValue 读写表单模型', async () => {
    const { wrapper } = await mountForm({ schema })
    const api = exposedOf(wrapper)
    api.setFieldsValue({ name: '批量填充' })
    expect(api.getFieldsValue()).toEqual({ name: '批量填充' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ name: '批量填充' }])
  })

  it('resetFields：清空模型并 emit update:modelValue({}) 与 reset', async () => {
    const { wrapper } = await mountForm({ schema, modelValue: { name: '旧值' } })
    const api = exposedOf(wrapper)
    api.resetFields()
    await Promise.resolve()
    expect(api.getFieldsValue()).toEqual({})
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{}])
    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('必填字段为空时 validate() 返回 false', async () => {
    const withRule: ProFormSchema[] = [
      { field: 'name', label: '名称', rules: [{ required: true, message: '必填' }] },
    ]
    const { wrapper } = await mountForm({ schema: withRule, modelValue: { name: '' } })
    const api = exposedOf(wrapper)
    await expect(api.validate()).resolves.toBe(false)
  })

  it('validate()：有值时校验通过返回 true', async () => {
    const withRule: ProFormSchema[] = [
      { field: 'name', label: '名称', rules: [{ required: true, message: '必填' }] },
    ]
    const { wrapper } = await mountForm({ schema: withRule, modelValue: { name: '有值' } })
    const api = exposedOf(wrapper)
    await expect(api.validate()).resolves.toBe(true)
  })
})
