import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import type { TokenInfo } from '@/utils/auth'
import { removeToken, setToken } from '@/utils/auth'
import { router } from '@/router'
import { usePermission } from '@/router/usePermission'
import { usePermissionStore } from '@/store/modules/permission'
import { useUserStore } from '@/store/modules/user'

/** 守卫用空页面组件（仅用于路由注册，不做渲染断言） */
const DummyPage = defineComponent({ name: 'DummyPage', render: () => h('div') })

function makeInfo(overrides: Partial<TokenInfo> = {}): TokenInfo {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expires: Date.now() + 86_400_000,
    ...overrides,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

afterEach(() => {
  removeToken()
  if (router.hasRoute('__TestAuth__')) router.removeRoute('__TestAuth__')
  if (router.hasRoute('__TestAuthSuper__')) router.removeRoute('__TestAuthSuper__')
})

describe('hasPerms（账号数据式权限，读 userStore.permissions）四态', () => {
  it('单值命中返回 true，未命中返回 false', () => {
    useUserStore().setPermissions(['perm:a', 'perm:b'])
    const { hasPerms } = usePermission()
    expect(hasPerms('perm:a')).toBe(true)
    expect(hasPerms('perm:c')).toBe(false)
  })

  it('数组为 AND 语义：全命中 true，部分命中 false', () => {
    useUserStore().setPermissions(['perm:a', 'perm:b'])
    const { hasPerms } = usePermission()
    expect(hasPerms(['perm:a', 'perm:b'])).toBe(true)
    expect(hasPerms(['perm:a', 'perm:c'])).toBe(false)
  })

  it('空入参（空串 / 空数组）恒 false', () => {
    useUserStore().setPermissions(['perm:a'])
    const { hasPerms } = usePermission()
    expect(hasPerms('')).toBe(false)
    expect(hasPerms([])).toBe(false)
    expect(hasPerms(['perm:a', ''])).toBe(false)
  })

  it('权限源含超管码 "*:*:*" 时放行任意码', () => {
    useUserStore().setPermissions(['*:*:*'])
    const { hasPerms } = usePermission()
    expect(hasPerms('anything')).toBe(true)
    expect(hasPerms(['a', 'b'])).toBe(true)
    expect(hasPerms('')).toBe(false)
  })

  it('权限源为空时除空入参语义外恒 false', () => {
    useUserStore().setPermissions([])
    const { hasPerms } = usePermission()
    expect(hasPerms('perm:a')).toBe(false)
    expect(hasPerms(['perm:a'])).toBe(false)
  })
})

describe('hasAuth（路由声明式权限，读当前路由 meta.auths）', () => {
  it('读当前路由 meta.auths：单值 / 数组 AND / 空入参 / 通配四态', async () => {
    // 预置非空菜单，避免守卫触发 initRouter 拉取动态路由
    usePermissionStore().wholeMenus = [
      { id: 1, path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
    ]
    setToken(makeInfo())
    router.addRoute({
      path: '/__test_auth__',
      name: '__TestAuth__',
      component: DummyPage,
      meta: { auths: ['auth:a', 'auth:b'] },
    })
    router.addRoute({
      path: '/__test_auth_super__',
      name: '__TestAuthSuper__',
      component: DummyPage,
      meta: { auths: ['*:*:*'] },
    })

    const { hasAuth } = usePermission()
    await router.push('/__test_auth__')
    expect(hasAuth('auth:a')).toBe(true)
    expect(hasAuth('auth:c')).toBe(false)
    expect(hasAuth(['auth:a', 'auth:b'])).toBe(true)
    expect(hasAuth(['auth:a', 'auth:c'])).toBe(false)
    expect(hasAuth('')).toBe(false)
    expect(hasAuth([])).toBe(false)

    await router.push('/__test_auth_super__')
    expect(hasAuth('anything')).toBe(true)
  })

  it('不串源：hasAuth 只读 meta.auths，账号 permissions 不参与判定', async () => {
    usePermissionStore().wholeMenus = [
      { id: 1, path: '/welcome', name: 'Welcome', meta: { title: '首页' } },
    ]
    useUserStore().setPermissions(['perm:from:store'])
    setToken(makeInfo())
    router.addRoute({
      path: '/__test_auth__',
      name: '__TestAuth__',
      component: DummyPage,
      meta: { auths: ['auth:from:meta'] },
    })

    await router.push('/__test_auth__')
    const { hasAuth } = usePermission()
    expect(hasAuth('auth:from:meta')).toBe(true)
    expect(hasAuth('perm:from:store')).toBe(false)
  })
})

describe('hasPerms / hasAuth 数据源互斥', () => {
  it('hasPerms 只读账号 permissions，路由 meta.auths 不参与判定', () => {
    useUserStore().setPermissions(['perm:from:store'])
    const { hasPerms } = usePermission()
    expect(hasPerms('perm:from:store')).toBe(true)
    expect(hasPerms('auth:only:in:meta')).toBe(false)
  })
})
