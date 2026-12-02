/**
 * v-auth / v-perms 权限指令（business 层）
 *
 * - v-auth：读当前路由 meta.auths（路由声明式），无权限则隐藏元素
 * - v-perms：读 useUserStore().permissions（账号数据式），无权限则隐藏元素
 *
 * 指令只做 DOM 显隐控制，不发起请求、不依赖任何 UI 库。
 * 用 watchEffect 建立响应式依赖：切角色 / 登出后自动显隐；unmounted 时停止 effect。
 * 降级：usePermission 内部已保证 hook 缺失返回恒 false，指令不会崩。
 */
import type { Directive, DirectiveBinding, WatchStopHandle } from 'vue'
import { watchEffect } from 'vue'
import type { AuthCodes } from '@/types/permission'
import { usePermission } from '@/router/usePermission'

/** 元素 → effect 停止句柄，避免内存泄漏 */
const effectStops = new WeakMap<HTMLElement, WatchStopHandle>()

/** 切换元素显隐（用 display 而非移除节点，避免重复挂载开销） */
function toggle(el: HTMLElement, visible: boolean): void {
  el.style.display = visible ? '' : 'none'
}

/** 创建权限指令：checker 决定用 hasAuth 还是 hasPerms */
function createPermissionDirective(
  pick: (api: ReturnType<typeof usePermission>) => (codes: AuthCodes) => boolean,
): Directive<HTMLElement, AuthCodes> {
  return {
    mounted(el: HTMLElement, binding: DirectiveBinding<AuthCodes>) {
      const api = usePermission()
      const check = pick(api)
      const stop = watchEffect(() => {
        toggle(el, check(binding.value))
      })
      effectStops.set(el, stop)
    },
    updated(el: HTMLElement, binding: DirectiveBinding<AuthCodes>) {
      // binding.value 变化会被 watchEffect 追踪；这里仅兜底立即刷新
      const api = usePermission()
      toggle(el, pick(api)(binding.value))
    },
    unmounted(el: HTMLElement) {
      effectStops.get(el)?.()
      effectStops.delete(el)
    },
  }
}

/** v-auth：元素仅在 hasAuth(value) 为真时显示（读 meta.auths） */
export const authDirective = createPermissionDirective(api => api.hasAuth)

/** v-perms：元素仅在 hasPerms(value) 为真时显示（读 permissions） */
export const permsDirective = createPermissionDirective(api => api.hasPerms)
