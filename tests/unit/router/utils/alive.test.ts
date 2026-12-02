/**
 * keep-alive 缓存调度：路由 + 模式 → 对哪个 name 做哪种缓存操作。
 * 刷新走"先删缓存、再延时重建"，这里锁住操作序列与调度时序。
 */
import { describe, expect, it, vi } from 'vitest'
import { handleAliveRoute, resolveAliveOperations } from '@/router/utils/alive'

describe('router / keep-alive 调度', () => {
  it('无 name 时不产生任何操作', () => {
    expect(resolveAliveOperations(undefined, 'add')).toEqual([])
    expect(resolveAliveOperations(null, 'delete')).toEqual([])
    expect(resolveAliveOperations('', undefined)).toEqual([])
  })

  it('显式模式各自只产生一条操作', () => {
    expect(resolveAliveOperations('User', 'add')).toEqual([{ mode: 'add', name: 'User' }])
    expect(resolveAliveOperations('User', 'delete')).toEqual([{ mode: 'delete', name: 'User' }])
    expect(resolveAliveOperations('User', 'refresh')).toEqual([{ mode: 'refresh', name: 'User' }])
  })

  it('缺省模式走「先删后加」，模拟刷新', () => {
    expect(resolveAliveOperations('User', undefined)).toEqual([
      { mode: 'delete', name: 'User' },
      { mode: 'add', name: 'User' },
    ])
  })

  it('单条操作直接执行，不排延时任务', () => {
    const cacheOperate = vi.fn()
    const scheduleRefresh = vi.fn()
    handleAliveRoute('User', 'add', { cacheOperate, scheduleRefresh })

    expect(cacheOperate).toHaveBeenCalledWith({ mode: 'add', name: 'User' })
    expect(scheduleRefresh).not.toHaveBeenCalled()
  })

  it('刷新时先删缓存，再把重建任务交给 scheduleRefresh（100ms）', () => {
    const cacheOperate = vi.fn()
    const scheduleRefresh = vi.fn((task: () => void) => task())
    handleAliveRoute('User', undefined, { cacheOperate, scheduleRefresh })

    expect(scheduleRefresh).toHaveBeenCalledTimes(1)
    expect(scheduleRefresh.mock.calls[0][1]).toBe(100)
    expect(cacheOperate.mock.calls).toEqual([
      [{ mode: 'delete', name: 'User' }],
      [{ mode: 'add', name: 'User' }],
    ])
  })

  it('name 为空时不做任何副作用', () => {
    const cacheOperate = vi.fn()
    const scheduleRefresh = vi.fn()
    handleAliveRoute(undefined, 'refresh', { cacheOperate, scheduleRefresh })
    expect(cacheOperate).not.toHaveBeenCalled()
    expect(scheduleRefresh).not.toHaveBeenCalled()
  })
})
