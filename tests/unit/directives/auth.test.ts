/**
 * v-auth / v-perms 权限指令两态测试
 *
 * - v-auth 读路由 meta.auths（mock @/router/index 提供可控 currentRoute）
 * - v-perms 读 useUserStore().permissions（createTestingPinia initialState 预置）
 * - 有/无权限均断言，含数组 AND、超管通配、响应式联动与 binding 更新
 */
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue'
import type { Directive, Ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { authDirective, permsDirective } from '@/directives/auth'
import { router } from '@/router/index'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

// mock 真实 router：usePermission 的 hasAuth 读 router.currentRoute.meta.auths，
// 用可控 ref 替代，测试内直接改 meta.auths 驱动两态与响应式。
vi.mock('@/router/index', async () => {
  const { ref: vueRef } = await import('vue')
  return { router: { currentRoute: vueRef({ meta: {} }) } }
})

const AUTH_CODE = 'sys:user:add'
const VIEW_CODE = 'sys:view:read'

/** 指令绑定值（render 内读取，变更后触发指令 updated 钩子） */
const authCodes = ref<string | string[]>(AUTH_CODE)
const permsCodes = ref<string | string[]>(AUTH_CODE)

/** 宿主工厂：单 defineComponent 调用点，避免 vue/one-component-per-file 多定义 */
function createHost(
  directive: Directive<HTMLElement, string | string[]>,
  codes: Ref<string | string[]>,
) {
  return defineComponent({
    name: 'PermHost',
    setup() {
      return () =>
        withDirectives(h('button', { 'data-testid': 'target' }, 'ok'), [[directive, codes.value]])
    },
  })
}

function displayOf(wrapper: VueWrapper): string {
  return (wrapper.get('[data-testid="target"]').element as HTMLElement).style.display
}

function setRouteAuths(auths: string[] | undefined): void {
  router.currentRoute.value.meta.auths = auths
}

async function mountAuthHost(initialPermissions: string[] = []) {
  return mountWithPlugins(createHost(authDirective, authCodes), {
    initialState: { user: { permissions: initialPermissions } },
  })
}

async function mountPermsHost(initialPermissions: string[] = []) {
  return mountWithPlugins(createHost(permsDirective, permsCodes), {
    initialState: { user: { permissions: initialPermissions } },
  })
}

describe('v-auth 指令（路由声明式权限）', () => {
  beforeEach(() => {
    setRouteAuths(undefined)
    authCodes.value = AUTH_CODE
  })

  it('meta.auths 含权限码 → 可见', async () => {
    setRouteAuths([AUTH_CODE, VIEW_CODE])
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).not.toBe('none')
  })

  it('meta.auths 不含权限码 → 隐藏', async () => {
    setRouteAuths([VIEW_CODE])
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('meta.auths 缺失 → 隐藏（无声明即不授权）', async () => {
    setRouteAuths(undefined)
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('数组 AND：全部命中可见', async () => {
    setRouteAuths([AUTH_CODE, VIEW_CODE])
    authCodes.value = [AUTH_CODE, VIEW_CODE]
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).not.toBe('none')
  })

  it('数组 AND：部分命中隐藏', async () => {
    setRouteAuths([VIEW_CODE])
    authCodes.value = [AUTH_CODE, VIEW_CODE]
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('空权限码 → 隐藏', async () => {
    setRouteAuths([AUTH_CODE])
    authCodes.value = []
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('超管码 *:*:* 放行任意权限码', async () => {
    setRouteAuths(['*:*:*'])
    authCodes.value = 'any:code:here'
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).not.toBe('none')
  })

  it('响应式：meta.auths 变化后自动显隐', async () => {
    setRouteAuths([])
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).toBe('none')

    setRouteAuths([AUTH_CODE])
    await nextTick()
    expect(displayOf(wrapper)).not.toBe('none')

    setRouteAuths([])
    await nextTick()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('binding 更新：v-auth 值变化经 updated 钩子即时刷新', async () => {
    setRouteAuths([AUTH_CODE, VIEW_CODE])
    authCodes.value = AUTH_CODE
    const { wrapper } = await mountAuthHost()
    expect(displayOf(wrapper)).not.toBe('none')

    authCodes.value = VIEW_CODE
    await nextTick()
    expect(displayOf(wrapper)).not.toBe('none')

    authCodes.value = 'sys:missing:x'
    await nextTick()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('卸载不报错（effect 停止句柄正常清理）', async () => {
    setRouteAuths([AUTH_CODE])
    const { wrapper } = await mountAuthHost()
    expect(() => wrapper.unmount()).not.toThrow()
  })
})

describe('v-perms 指令（账号数据式权限）', () => {
  beforeEach(() => {
    permsCodes.value = AUTH_CODE
  })

  it('permissions 含权限码 → 可见', async () => {
    const { wrapper } = await mountPermsHost([AUTH_CODE, VIEW_CODE])
    expect(displayOf(wrapper)).not.toBe('none')
  })

  it('permissions 不含权限码 → 隐藏', async () => {
    const { wrapper } = await mountPermsHost([VIEW_CODE])
    expect(displayOf(wrapper)).toBe('none')
  })

  it('permissions 为空 → 隐藏', async () => {
    const { wrapper } = await mountPermsHost([])
    expect(displayOf(wrapper)).toBe('none')
  })

  it('数组 AND：全部命中可见，部分命中隐藏', async () => {
    permsCodes.value = [AUTH_CODE, VIEW_CODE]
    const granted = await mountPermsHost([AUTH_CODE, VIEW_CODE])
    expect(displayOf(granted.wrapper)).not.toBe('none')
    await granted.wrapper.unmount()

    const partial = await mountPermsHost([AUTH_CODE])
    expect(displayOf(partial.wrapper)).toBe('none')
  })

  it('空权限码 → 隐藏', async () => {
    permsCodes.value = []
    const { wrapper } = await mountPermsHost([AUTH_CODE])
    expect(displayOf(wrapper)).toBe('none')
  })

  it('超管码 *:*:* 放行任意权限码', async () => {
    permsCodes.value = 'any:code:here'
    const { wrapper } = await mountPermsHost(['*:*:*'])
    expect(displayOf(wrapper)).not.toBe('none')
  })

  it('响应式：permissions 变化后自动显隐', async () => {
    const { wrapper, pinia } = await mountPermsHost([])
    expect(displayOf(wrapper)).toBe('none')

    const userStore = useUserStore(pinia)
    userStore.permissions = [AUTH_CODE]
    await nextTick()
    expect(displayOf(wrapper)).not.toBe('none')

    userStore.permissions = []
    await nextTick()
    expect(displayOf(wrapper)).toBe('none')
  })

  it('binding 更新：v-perms 值变化经 updated 钩子即时刷新', async () => {
    permsCodes.value = AUTH_CODE
    const { wrapper } = await mountPermsHost([AUTH_CODE, VIEW_CODE])
    expect(displayOf(wrapper)).not.toBe('none')

    permsCodes.value = 'sys:missing:x'
    await nextTick()
    expect(displayOf(wrapper)).toBe('none')
  })
})
