<script setup lang="ts">
/**
 * ProForm —— schema 驱动表单（组件 B / T9）。
 *
 * - 10+ 控件：input / textarea / inputNumber / select / dictSelect / cascader /
 *   datePicker / dateRange / timePicker / timeRange / radio / checkbox / switch /
 *   slider / rate / upload / custom；
 * - 联动：componentProps / hidden / disabled / options 均可传函数，
 *   以 formModel 为入参实现动态联动；
 * - 校验：schema.rules 映射为 async-validator 规则，validate 通过后
 *   emit submit（payload 已按 formatter 格式化）。
 *
 * props 合并策略：控件默认值（placeholder/disabled 等）先入 base，再被
 * componentProps 覆盖（componentProps 优先级最高）；受控值 model-value 与
 * update 事件在模板中位于 v-bind 之后，防止 componentProps 破坏受控逻辑。
 */
import { computed, ref, watch } from 'vue'
import {
  Form,
  FormItem,
  Row,
  Col,
  Button,
  Input,
  InputNumber,
  Select,
  Option,
  Radio,
  RadioGroup,
  Checkbox,
  CheckboxGroup,
  Switch,
  DatePicker,
  TimePicker,
  Cascader,
  Slider,
  Rate,
  Tooltip,
  Icon,
} from 'view-ui-plus'
import DictSelect from '@/components/DictSelect'
import Upload from '@/components/Upload'
import { useFormState } from '@/components/shared/useFormState'
import type { ProFormSchema, DictItem } from '@/types/components'
import type { DictSelectValue } from '@/components/DictSelect/src/types'
import type { ProFormProps, ProFormPayload } from './types'

defineOptions({ name: 'ProForm' })

/** Checkbox 多选值类型；模板内联 `Array<string | number>` 的竖线会被 vue-eslint-parser 误判为过滤器，故收敛到 script 层 */
type CheckboxValue = Array<string | number>

const props = withDefaults(defineProps<ProFormProps>(), {
  modelValue: () => ({}),
  labelWidth: 'auto',
  labelPosition: 'left',
  span: 24,
  actionInRow: false,
  actionSpan: 24,
  actionOffset: 0,
  hideRequiredMark: false,
  disabled: false,
  loading: false,
  inline: false,
  submitText: '提交',
  resetText: '重置',
  hideAction: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', model: Record<string, unknown>): void
  (e: 'submit', payload: ProFormPayload): void
  (e: 'validate-error', errors: unknown): void
  (e: 'reset'): void
}>()

/** 表单状态复用 P2 冻结的 useFormState（不重复造轮子） */
const { model, setFields, getFields } = useFormState({
  initialValues: { ...props.modelValue },
})

const formRef = ref<{ validate: () => Promise<boolean>; resetFields: () => void } | null>(null)

/** 确保 schema 中带点路径（a.b）的父级对象在 model 中存在；
 *  view-ui-plus FormItem 按 prop path 取值时要求路径可达，否则报
 *  "please transfer a valid prop path to form item!" */
function ensurePath(field: string): void {
  const segments = field.split('.')
  let current = model.value as Record<string, unknown>
  for (const key of segments.slice(0, -1)) {
    if (typeof current[key] !== 'object' || current[key] === null) current[key] = {}
    current = current[key] as Record<string, unknown>
  }
}

/** 字段读取（支持 a.b 路径） */
function getFieldValue(field: string): unknown {
  if (!field.includes('.')) return model.value[field]
  let current: unknown = model.value
  for (const key of field.split('.')) {
    if (current === null || current === undefined) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

/** 字段写入（支持 a.b 路径），写入后同步 v-model */
function setFieldValue(field: string, value: unknown): void {
  if (field.includes('.')) {
    ensurePath(field)
    const segments = field.split('.')
    let current = model.value as Record<string, unknown>
    for (const key of segments.slice(0, -1)) {
      current = current[key] as Record<string, unknown>
    }
    current[segments[segments.length - 1] as string] = value
  } else {
    model.value[field] = value
  }
  emit('update:modelValue', getFields())
}

/** 初始化：为 schema 中带点路径的字段预建父级对象（FormItem mounted 前必须就绪） */
for (const schemaField of props.schema) {
  if (schemaField.field.includes('.')) ensurePath(schemaField.field)
}

/** 外部 v-model 回灌（仅回写有差异的键，防循环） */
watch(
  () => props.modelValue,
  next => {
    const changed = Object.entries(next ?? {}).some(([key, value]) => model.value[key] !== value)
    if (changed) setFields({ ...(next ?? {}) })
  },
  { deep: true },
)

/** 校验规则映射：ProFormRule → async-validator 规则（pattern 字符串转 RegExp）。
 *  契约层 ProFormRule.pattern 仅描述 string，运行时规则对象形状由 iView FormItem 消费 */
function rulesOf(field: ProFormSchema): Record<string, unknown>[] | undefined {
  if (!field.rules?.length) return undefined
  return field.rules.map(rule => ({
    ...rule,
    pattern: typeof rule.pattern === 'string' ? new RegExp(rule.pattern) : rule.pattern,
  }))
}

/** hidden / disabled / options / componentProps 动态求值（联动入口） */
function isHidden(field: ProFormSchema): boolean {
  return typeof field.hidden === 'function' ? field.hidden(model.value) : !!field.hidden
}

function isDisabled(field: ProFormSchema): boolean {
  if (props.disabled) return true
  return typeof field.disabled === 'function' ? field.disabled(model.value) : !!field.disabled
}

function optionsOf(field: ProFormSchema): DictItem[] {
  if (typeof field.options === 'function') return field.options(model.value)
  return field.options ?? []
}

/** 控件统一 props：默认值（placeholder/disabled）先入 base，再被 componentProps
 *  覆盖（componentProps 优先级最高，可自定义占位符等）；defaults 用于按控件类型
 *  替换默认 placeholder（如选择类控件为"请选择xx"） */
function controlProps(
  field: ProFormSchema,
  defaults: Record<string, unknown> = {},
): Record<string, unknown> {
  const base = {
    placeholder: `请输入${field.label ?? ''}`,
    disabled: isDisabled(field),
    ...defaults,
  }
  const dynamic =
    typeof field.componentProps === 'function'
      ? field.componentProps(model.value)
      : (field.componentProps ?? {})
  return { ...base, ...dynamic }
}

/** 可见字段（hidden 字段不渲染、不参与校验与提交） */
const visibleFields = computed(() => props.schema.filter(field => !isHidden(field)))

/** 提交：校验通过后按 formatter 格式化字段值。
 *  注意：view-ui-plus Form.validate 以 resolve(false) 表达校验失败（从不 reject），
 *  不能用 try/catch 拦截失败分支 */
async function submit(): Promise<void> {
  const valid = (await formRef.value?.validate()) ?? true
  if (!valid) {
    emit('validate-error', false)
    return
  }
  const payload: Record<string, unknown> = {}
  for (const field of visibleFields.value) {
    const value = getFieldValue(field.field)
    payload[field.field] = field.formatter ? field.formatter(value) : value
  }
  emit('submit', payload)
}

/** 重置：恢复初始值并同步 v-model */
function handleReset(): void {
  formRef.value?.resetFields()
  for (const key of Object.keys(model.value)) {
    delete model.value[key]
  }
  emit('update:modelValue', {})
  emit('reset')
}

/** 校验（暴露给父组件）；失败同样走 resolve(false)，需按布尔值判定 */
async function validate(): Promise<boolean> {
  const valid = (await formRef.value?.validate()) ?? true
  if (!valid) {
    emit('validate-error', false)
  }
  return valid
}

defineExpose({
  validate,
  resetFields: handleReset,
  setFieldsValue: (values: Record<string, unknown>): void => {
    setFields(values)
    emit('update:modelValue', getFields())
  },
  getFieldsValue: getFields,
})
</script>

<template>
  <!-- iView 的 label-width 只接受数字；'auto' 会变成非法的 'autopx' 并告警，交给 CSS 自适应 -->
  <Form
    ref="formRef"
    :model="model"
    :label-width="labelWidth === 'auto' ? undefined : labelWidth"
    :label-position="labelPosition"
    :inline="inline"
    :hide-required-mark="hideRequiredMark"
  >
    <!-- 非行内模式：栅格布局 -->
    <Row v-if="!inline" :gutter="16">
      <Col v-for="field in visibleFields" :key="field.field" v-bind="field.colProps ?? { span }">
        <FormItem :prop="field.field" :rules="rulesOf(field)" :label="field.label">
          <template v-if="field.tooltip || $slots[`label-${field.field}`]" #label>
            <slot
              v-if="$slots[`label-${field.field}`]"
              :name="`label-${field.field}`"
              :field="field.field"
            />
            <span v-else>{{ field.label }}</span>
            <Tooltip v-if="field.tooltip" :content="field.tooltip" max-width="240" transfer>
              <Icon
                type="ios-help-circle-outline"
                class="re-pro-form__tooltip ml-1 cursor-help text-text-secondary"
              />
            </Tooltip>
          </template>

          <slot
            v-if="field.component === 'custom' || (!field.component && field.slot)"
            :name="`form-${field.field}`"
            :form-model="model"
            :field="field.field"
          />
          <template v-else>
            <Input
              v-if="!field.component || field.component === 'input'"
              clearable
              v-bind="controlProps(field)"
              :model-value="getFieldValue(field.field) as string"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Input
              v-else-if="field.component === 'textarea'"
              type="textarea"
              v-bind="controlProps(field)"
              :model-value="getFieldValue(field.field) as string"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <InputNumber
              v-else-if="field.component === 'inputNumber'"
              v-bind="controlProps(field)"
              :model-value="getFieldValue(field.field) as number"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Select
              v-else-if="field.component === 'select'"
              clearable
              transfer
              v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
              :model-value="getFieldValue(field.field)"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            >
              <Option
                v-for="item in optionsOf(field)"
                :key="String(item.value)"
                :value="item.value"
                :label="item.label"
                :disabled="item.disabled"
              >
                {{ item.label }}
              </Option>
            </Select>
            <DictSelect
              v-else-if="field.component === 'dictSelect'"
              v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
              :dict-code="field.dictCode"
              :model-value="getFieldValue(field.field) as DictSelectValue"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Cascader
              v-else-if="field.component === 'cascader'"
              transfer
              v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
              :data="optionsOf(field)"
              :model-value="getFieldValue(field.field) as string[]"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <DatePicker
              v-else-if="field.component === 'datePicker'"
              type="date"
              transfer
              v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
              :model-value="getFieldValue(field.field) as string"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <DatePicker
              v-else-if="field.component === 'dateRange'"
              type="daterange"
              placement="bottom-end"
              transfer
              v-bind="controlProps(field)"
              :model-value="getFieldValue(field.field) as string[]"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <TimePicker
              v-else-if="field.component === 'timePicker'"
              type="time"
              transfer
              v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
              :model-value="getFieldValue(field.field) as string"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <TimePicker
              v-else-if="field.component === 'timeRange'"
              type="timerange"
              placement="bottom-end"
              transfer
              v-bind="controlProps(field)"
              :model-value="getFieldValue(field.field) as string[]"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <RadioGroup
              v-else-if="field.component === 'radio'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="getFieldValue(field.field)"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            >
              <Radio
                v-for="item in optionsOf(field)"
                :key="String(item.value)"
                :label="item.value"
                :disabled="item.disabled"
              >
                {{ item.label }}
              </Radio>
            </RadioGroup>
            <CheckboxGroup
              v-else-if="field.component === 'checkbox'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="getFieldValue(field.field) as CheckboxValue"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            >
              <Checkbox
                v-for="item in optionsOf(field)"
                :key="String(item.value)"
                :label="String(item.value)"
                :disabled="item.disabled"
              >
                {{ item.label }}
              </Checkbox>
            </CheckboxGroup>
            <Switch
              v-else-if="field.component === 'switch'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="Boolean(getFieldValue(field.field))"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Slider
              v-else-if="field.component === 'slider'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="getFieldValue(field.field) as number"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Rate
              v-else-if="field.component === 'rate'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="getFieldValue(field.field) as number"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <Upload
              v-else-if="field.component === 'upload'"
              v-bind="controlProps(field, { placeholder: undefined })"
              :model-value="getFieldValue(field.field) as string[]"
              @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
            />
            <slot v-else :name="`form-${field.field}`" :form-model="model" :field="field.field" />
          </template>
        </FormItem>
      </Col>
      <Col v-if="!inline && actionInRow && $slots.action" :span="actionSpan" :offset="actionOffset">
        <slot name="action" :submit="submit" :reset="handleReset" :loading="loading" />
      </Col>
    </Row>

    <!-- 行内模式（查询表单）：逐项平铺，常用控件简化支持 -->
    <template v-if="inline">
      <FormItem
        v-for="field in visibleFields"
        :key="field.field"
        :prop="field.field"
        :rules="rulesOf(field)"
        :label="field.label"
      >
        <template v-if="field.tooltip || $slots[`label-${field.field}`]" #label>
          <slot
            v-if="$slots[`label-${field.field}`]"
            :name="`label-${field.field}`"
            :field="field.field"
          />
          <span v-else>{{ field.label }}</span>
          <Tooltip v-if="field.tooltip" :content="field.tooltip" max-width="240" transfer>
            <Icon
              type="ios-help-circle-outline"
              class="re-pro-form__tooltip ml-1 cursor-help text-text-secondary"
            />
          </Tooltip>
        </template>
        <slot
          v-if="field.component === 'custom' || (!field.component && field.slot)"
          :name="`form-${field.field}`"
          :form-model="model"
          :field="field.field"
        />
        <template v-else>
          <Input
            v-if="!field.component || field.component === 'input' || field.component === 'textarea'"
            clearable
            v-bind="controlProps(field)"
            :model-value="getFieldValue(field.field) as string"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          />
          <Select
            v-else-if="field.component === 'select'"
            clearable
            transfer
            v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
            :model-value="getFieldValue(field.field)"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          >
            <Option
              v-for="item in optionsOf(field)"
              :key="String(item.value)"
              :value="item.value"
              :label="item.label"
              :disabled="item.disabled"
            >
              {{ item.label }}
            </Option>
          </Select>
          <DictSelect
            v-else-if="field.component === 'dictSelect'"
            v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
            :dict-code="field.dictCode"
            :model-value="getFieldValue(field.field) as DictSelectValue"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          />
          <DatePicker
            v-else-if="field.component === 'datePicker'"
            type="date"
            transfer
            v-bind="controlProps(field, { placeholder: `请选择${field.label ?? ''}` })"
            :model-value="getFieldValue(field.field) as string"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          />
          <DatePicker
            v-else-if="field.component === 'dateRange'"
            type="daterange"
            placement="bottom-end"
            transfer
            v-bind="controlProps(field)"
            :model-value="getFieldValue(field.field) as string[]"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          />
          <InputNumber
            v-else-if="field.component === 'inputNumber'"
            v-bind="controlProps(field)"
            :model-value="getFieldValue(field.field) as number"
            @update:model-value="(v: unknown) => setFieldValue(field.field, v)"
          />
          <slot v-else :name="`form-${field.field}`" :form-model="model" :field="field.field" />
        </template>
      </FormItem>

      <FormItem>
        <slot name="action" :submit="submit" :reset="handleReset" :loading="loading">
          <Button v-if="!hideAction" type="primary" :loading="loading" @click="submit">
            {{ submitText }}
          </Button>
          <Button v-if="!hideAction" style="margin-left: 8px" @click="handleReset">
            {{ resetText }}
          </Button>
        </slot>
      </FormItem>
    </template>

    <!-- 默认操作区（非行内模式，actionInRow 时已放进 Row） -->
    <slot
      v-if="!inline && !actionInRow"
      name="action"
      :submit="submit"
      :reset="handleReset"
      :loading="loading"
    >
      <Button v-if="!hideAction" type="primary" :loading="loading" @click="submit">
        {{ submitText }}
      </Button>
      <Button v-if="!hideAction" style="margin-left: 8px" @click="handleReset">
        {{ resetText }}
      </Button>
    </slot>
    <slot />
  </Form>
</template>
