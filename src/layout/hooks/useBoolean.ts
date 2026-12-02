import { ref } from 'vue'
import type { BooleanState } from '../types'

/** 布尔状态机，供弹层（lay-search）等开关场景复用 */
export function useBoolean(initial = false): BooleanState {
  const value = ref(initial)
  return {
    value,
    setTrue: () => (value.value = true),
    setFalse: () => (value.value = false),
    toggle: () => (value.value = !value.value),
  }
}
