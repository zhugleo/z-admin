/**
 * usePermission —— 统一权限判定 hook（business 层）
 *
 * 唯一对外提供 hasAuth / hasPerms 的入口（组件 B 与指令消费）。
 * - hasAuth：读当前路由 meta.auths（路由声明式权限，OR 不敏感，走 matchPermissionCodes 的 AND）
 * - hasPerms：读 useUserStore().permissions（账号数据式权限）
 *
 * 返回的是普通函数 (codes) => boolean，不是 ref/computed。函数内部读取
 * router.currentRoute 与 userStore.permissions 时即在 render/computed getter 中
 * 建立响应式依赖：切角色 / 登出后 ReAuth/RePerms 自动重求值（见 usePermissionSafe 注释）。
 *
 * hook 缺失降级：Pinia 未安装或 store 不可用时只 warn 一次，返回恒 false 安全函数，不崩。
 */
import type { HasAuth, HasPerms, PermissionApi } from '@/types/permission'
import { matchPermissionCodes } from '@/utils/auth'
import { useUserStore } from '@/store/modules/user'
import { router } from './index'

let warned = false
function warnOnce(error: unknown): void {
  if (warned) return
  warned = true
  console.warn('[usePermission] 权限数据源不可用，已降级为无权限（仅提示一次）：', error)
}

/**
 * 获取权限判定 API。
 * 返回的 hasAuth / hasPerms 应在 computed getter 或 render 中调用以追踪响应式依赖。
 */
export function usePermission(): PermissionApi {
  let userStore: ReturnType<typeof useUserStore> | undefined
  try {
    userStore = useUserStore()
  } catch (error) {
    warnOnce(error)
  }

  const hasAuth: HasAuth = codes => {
    if (!userStore) return false
    const auths = router.currentRoute.value.meta.auths as string[] | undefined
    return matchPermissionCodes(codes, auths)
  }

  const hasPerms: HasPerms = codes => {
    if (!userStore) return false
    return matchPermissionCodes(codes, userStore.permissions)
  }

  return { hasAuth, hasPerms }
}
