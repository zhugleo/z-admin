/**
 * usePermissionSafe —— 组件层消费 usePermission() 的安全包装。
 *
 * 职责：
 * - 唯一 import 来源是 business 层 @/router/usePermission 的 usePermission()（permission 定稿）；
 *   @/utils/auth 只有纯匹配函数 matchPermissionCodes，不含响应式数据源，禁止给组件用。
 * - "hook 缺失只 warn 不崩"：usePermission 内部已做降级（warn 一次并返回恒 false 安全函数），
 *   这里再加一层 try/catch 作为安全网（如 Pinia 完全未安装导致调用抛错），返回恒 false 函数，
 *   保证 ReAuth / RePerms 任何情况下都不崩。
 *
 * 注意：hasAuth / hasPerms 是普通函数，必须在 computed getter 或 render 中调用才能追踪响应式
 * 依赖（切角色 / 登出后自动显隐）；不要在 setup 顶层直接求值成布尔常量。
 */
import { usePermission } from '@/router/usePermission'
import type { HasAuth, PermissionApi } from '@/types/permission'

const DENY: HasAuth = () => false

/** 恒无权限的安全返回值（hasAuth / hasPerms 共用恒 false 函数） */
const SAFE_FALLBACK: PermissionApi = { hasAuth: DENY, hasPerms: DENY }

/** 只 warn 一次的标记，避免多个组件重复告警 */
let warned = false

function warnOnce(owner: string, error: unknown): void {
  if (warned) return
  warned = true
  console.warn(`[${owner}] 权限 hook 不可用，已降级为无权限（仅提示一次）：`, error)
}

/**
 * 获取权限判定 API，异常时降级为恒 false。
 *
 * @param owner 调用方组件名，用于告警定位（如 'ReAuth'）
 */
export function usePermissionSafe(owner: string): PermissionApi {
  try {
    const api = usePermission()
    if (api && typeof api.hasAuth === 'function' && typeof api.hasPerms === 'function') {
      return api
    }
    warnOnce(owner, new Error('usePermission() 返回值不符合 PermissionApi 契约'))
    return SAFE_FALLBACK
  } catch (error) {
    warnOnce(owner, error)
    return SAFE_FALLBACK
  }
}
