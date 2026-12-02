/**
 * usePermission 的降级路径：Pinia 未安装 / store 不可用时
 * 只告警一次并返回恒 false 的判定函数，不能抛错。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePermission } from '@/router/usePermission'

describe('usePermission / 降级', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('没有 Pinia 时返回恒 false 函数，并只告警一次', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const api = usePermission()
    expect(api.hasAuth(['sys:user:add'])).toBe(false)
    expect(api.hasPerms(['sys:user:add'])).toBe(false)

    const again = usePermission()
    expect(again.hasAuth([])).toBe(false)
    expect(again.hasPerms([])).toBe(false)

    expect(warn).toHaveBeenCalledTimes(1)
  })
})
