<script setup lang="ts">
/**
 * ProForm 用法示例：schema 驱动、10+ 控件、联动（hidden/disabled/options 为函数）、
 * 校验规则、formatter、自定义插槽。
 */
import { ref } from 'vue'
import { Button, Card, Input, Message } from 'view-ui-plus'
import { ProForm } from '@/components'
import type { ProFormSchema } from '@/types/components'

const form = ref<Record<string, unknown>>({
  name: '',
  age: undefined,
  email: '',
  role: 'user',
  tags: [],
  enabled: true,
  birthday: '',
  range: [],
})

const statusOptions = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const schema: ProFormSchema[] = [
  {
    field: 'name',
    label: '姓名',
    component: 'input',
    rules: [
      { required: true, message: '姓名必填' },
      { pattern: '^[\\u4e00-\\u9fa5a-zA-Z0-9_]{2,16}$', message: '2-16 位中英文/数字' },
    ],
    tooltip: '这是姓名字段的说明文字',
  },
  {
    field: 'age',
    label: '年龄',
    component: 'inputNumber',
    min: 1,
    max: 120,
    formatter: value => (value === undefined || value === null ? undefined : Number(value)),
  },
  {
    field: 'email',
    label: '邮箱',
    component: 'input',
    rules: [{ pattern: '^\\S+@\\S+\\.\\S+$', message: '邮箱格式不正确' }],
  },
  { field: 'role', label: '角色', component: 'select', options: statusOptions },
  {
    field: 'tags',
    label: '标签',
    component: 'checkbox',
    options: [
      { value: 'dev', label: '开发' },
      { value: 'ops', label: '运维' },
      { value: 'qa', label: '测试' },
    ],
  },
  { field: 'enabled', label: '启用', component: 'switch' },
  { field: 'birthday', label: '生日', component: 'datePicker' },
  { field: 'range', label: '生效周期', component: 'dateRange' },
  // 联动：勾选“启用”才显示等级字段
  {
    field: 'level',
    label: '等级',
    component: 'radio',
    options: [
      { value: 'junior', label: '初级' },
      { value: 'senior', label: '高级' },
    ],
    hidden: model => model.enabled !== true,
  },
  // 联动：未填姓名时备注禁用
  {
    field: 'remark',
    label: '备注',
    component: 'textarea',
    disabled: model => !model.name,
    colProps: { span: 24 },
  },
  // 自定义渲染插槽
  { field: 'captcha', label: '验证码', component: 'custom', slot: 'captcha', span: 12 },
]

function handleSubmit(payload: Record<string, unknown>): void {
  Message.success(`校验通过：${JSON.stringify(payload)}`)
}
</script>

<template>
  <Card title="ProForm 示例" :bordered="false" dis-hover>
    <ProForm
      v-model="form"
      :schema="schema"
      submit-text="保存"
      :span="8"
      @submit="handleSubmit"
      @validate-error="() => Message.error('校验失败，请检查表单')"
    >
      <template #form-captcha>
        <Input placeholder="请输入验证码" style="width: 140px" />
        <Button style="margin-left: 8px">获取验证码</Button>
      </template>
    </ProForm>
    <div class="mt-4 text-text-secondary">当前模型：{{ form }}</div>
  </Card>
</template>
