/**
 * useBoolean：搜索弹层等开关场景的布尔状态机。
 */
import { describe, expect, it } from 'vitest'
import { useBoolean } from '@/layout/hooks/useBoolean'

describe('layout / useBoolean', () => {
  it('默认关闭，setTrue / setFalse 可切换', () => {
    const { value, setTrue, setFalse } = useBoolean()
    expect(value.value).toBe(false)
    setTrue()
    expect(value.value).toBe(true)
    setFalse()
    expect(value.value).toBe(false)
  })

  it('支持自定义初始值', () => {
    const { value } = useBoolean(true)
    expect(value.value).toBe(true)
  })

  it('toggle 取反', () => {
    const { value, toggle } = useBoolean()
    toggle()
    expect(value.value).toBe(true)
    toggle()
    expect(value.value).toBe(false)
  })
})
