/**
 * ProForm 演示页测试：schema 驱动字段渲染、自定义插槽、联动（hidden / disabled）、
 * 校验失败与通过两条提交链路、formatter 与 payload。
 */
import { describe, expect, it, vi } from 'vitest'
import { Button, Input, InputNumber, Message, Switch } from 'view-ui-plus'
import ProFormDemo from '@/views/demo/pro-form-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

type Wrapper = Awaited<ReturnType<typeof mountWithPlugins>>['wrapper']

function submitButton(wrapper: Wrapper) {
  return wrapper.findAll('button').find(button => button.text() === '保存')!
}

/** 找到 label 为 name 的输入控件（schema 顺序：name → email → remark） */
function inputByIndex(wrapper: Wrapper, index: number) {
  return wrapper.findAllComponents(Input)[index]
}

describe('demo · ProForm 示例页', () => {
  it('按 schema 渲染各控件与自定义验证码插槽', async () => {
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    const labels = [
      '姓名',
      '年龄',
      '邮箱',
      '角色',
      '标签',
      '启用',
      '生日',
      '生效周期',
      '等级',
      '备注',
    ]
    for (const label of labels) {
      expect(wrapper.text()).toContain(label)
    }
    expect(wrapper.find('input[placeholder="请输入验证码"]').exists()).toBe(true)
    expect(wrapper.findAll('button').some(button => button.text() === '获取验证码')).toBe(true)
    expect(wrapper.findComponent(InputNumber).exists()).toBe(true)
    expect(wrapper.text()).toContain('当前模型：')
  })

  it('校验失败：姓名为空提交 → validate-error 提示', async () => {
    const error = vi.spyOn(Message, 'error').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    await submitButton(wrapper).trigger('click')
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith('校验失败，请检查表单'), {
      timeout: 3000,
    })
    error.mockRestore()
  })

  it('校验通过：提交 payload 含表单值且年龄经 formatter 转数字', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    inputByIndex(wrapper, 0).vm.$emit('update:modelValue', '张三')
    wrapper.findComponent(InputNumber).vm.$emit('update:modelValue', '30')
    await Promise.resolve()

    await submitButton(wrapper).trigger('click')
    await vi.waitFor(() => expect(success).toHaveBeenCalled(), { timeout: 3000 })

    const payloadText = String(success.mock.calls[0][0])
    expect(payloadText).toContain('校验通过：')
    expect(payloadText).toContain('"name":"张三"')
    expect(payloadText).toContain('"age":30')
    success.mockRestore()
  })

  it('未填年龄时提交：formatter 返回 undefined，payload 不含 age', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => undefined as never)
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    inputByIndex(wrapper, 0).vm.$emit('update:modelValue', '王五')
    await Promise.resolve()

    await submitButton(wrapper).trigger('click')
    await vi.waitFor(() => expect(success).toHaveBeenCalled(), { timeout: 3000 })

    const payloadText = String(success.mock.calls[0][0])
    expect(payloadText).toContain('"name":"王五"')
    expect(payloadText).not.toContain('"age"')
    success.mockRestore()
  })

  it('联动：填写姓名前备注禁用，填写后启用', async () => {
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    const remark = () => wrapper.findAllComponents(Input).find(c => c.props('type') === 'textarea')!
    expect(remark().props('disabled')).toBe(true)

    inputByIndex(wrapper, 0).vm.$emit('update:modelValue', '李四')
    await Promise.resolve()
    expect(remark().props('disabled')).toBe(false)
  })

  it('联动：关闭「启用」开关后隐藏「等级」字段', async () => {
    const { wrapper } = await mountWithPlugins(ProFormDemo)
    expect(wrapper.text()).toContain('等级')

    wrapper.findComponent(Switch).vm.$emit('update:modelValue', false)
    await Promise.resolve()

    expect(wrapper.text()).not.toContain('等级')
  })

  it('自定义组件插槽通过 form-captcha 暴露到页面', async () => {
    const { wrapper } = await mountWithPlugins(ProFormDemo)

    const slotButton = wrapper
      .findAllComponents(Button)
      .find(button => button.text() === '获取验证码')
    expect(slotButton).toBeDefined()
  })
})
