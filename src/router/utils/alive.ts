/**
 * alive 纯函数模块（business 层，零 router/store 实例依赖）
 *
 * keep-alive 缓存调度：把"路由 + 操作模式"转换为对注入回调的调用序列。
 * 缓存列表的持有与修改由 permission store 负责，本模块只决定"对哪个 name 做哪种操作"，
 * 不 import store、不 import router，可独立单测。
 */
import type { CacheOperateMode, CacheOperatePayload } from '../types'

/** 延迟执行函数（注入，便于单测时同步执行） */
export type ScheduleRefresh = (task: () => void, delayMs: number) => void

/**
 * 计算 keep-alive 缓存操作。
 *
 * @param name 路由 name（keep-alive include 以 name 匹配）
 * @param mode 操作模式；undefined 表示"刷新"（先 delete 再延时 add）
 * @returns 需要执行的操作序列（由调用方应用到 store）
 */
export function resolveAliveOperations(
  name: string | undefined | null,
  mode: CacheOperateMode | undefined,
): CacheOperatePayload[] {
  if (!name) return []
  switch (mode) {
    case 'add':
      return [{ mode: 'add', name }]
    case 'delete':
      return [{ mode: 'delete', name }]
    case 'refresh':
      return [{ mode: 'refresh', name }]
    default:
      // 默认（无 mode）：先删除再延时重建，模拟页面刷新
      return [
        { mode: 'delete', name },
        { mode: 'add', name },
      ]
  }
}

/**
 * 执行 keep-alive 缓存调度。
 * 通过注入的 cacheOperate 与 scheduleRefresh 完成副作用，本函数本身无状态。
 *
 * @param name 路由 name
 * @param mode 操作模式
 * @param deps 注入的副作用回调
 */
export function handleAliveRoute(
  name: string | undefined | null,
  mode: CacheOperateMode | undefined,
  deps: {
    cacheOperate: (payload: CacheOperatePayload) => void
    scheduleRefresh: ScheduleRefresh
  },
): void {
  const operations = resolveAliveOperations(name, mode)
  if (operations.length === 0) return

  const [first, second] = operations
  deps.cacheOperate(first)
  if (second) deps.scheduleRefresh(() => deps.cacheOperate(second), 100)
}
