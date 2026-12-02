/**
 * useFormState —— ProForm 查询/提交表单共享状态：初始值、重置、字段读写、校验态。
 * 纯状态管理，不 import 任何 UI 库或业务模块。
 */
import { ref } from 'vue'
import type { Ref } from 'vue'

export type FormModel = Record<string, unknown>

export interface UseFormStateOptions {
  /** 表单初始值，reset 会回到该快照（构造时浅拷贝） */
  initialValues?: FormModel
}

export interface UseFormStateReturn {
  model: Ref<FormModel>
  loading: Ref<boolean>
  /** 设置单个字段值 */
  setField: (field: string, value: unknown) => void
  /** 批量设置字段值（合并） */
  setFields: (values: FormModel) => void
  /** 取当前表单模型的浅拷贝，避免外部直接改响应式对象 */
  getFields: () => FormModel
  /** 重置到初始值 */
  reset: () => void
}

/**
 * 表单状态 composable。
 *
 * reset 回到构造时的 initialValues 快照；若需要在运行中更新"初始值"（例如详情回填后
 * 以此为重置基准），可直接修改 model，再另行记录快照——本 composable 保持最小职责。
 */
export function useFormState(options: UseFormStateOptions = {}): UseFormStateReturn {
  const initial: FormModel = { ...(options.initialValues ?? {}) }
  const model = ref<FormModel>({ ...initial })
  const loading = ref(false)

  function setField(field: string, value: unknown): void {
    model.value[field] = value
  }

  function setFields(values: FormModel): void {
    model.value = { ...model.value, ...values }
  }

  function getFields(): FormModel {
    return { ...model.value }
  }

  function reset(): void {
    model.value = { ...initial }
  }

  return {
    model,
    loading,
    setField,
    setFields,
    getFields,
    reset,
  }
}
