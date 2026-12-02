/**
 * 权限演示页：三种权限用法（指令 / 组件 / 函数）在不同角色下的表现，
 * 以及切角色时写入 store、重算动态菜单与切换中态。
 *
 * 隔离：mock '@/router/index' 提供可控 currentRoute.meta.auths 与 initRouter，
 * 避免真实路由引擎/动态路由请求。
 */
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import PermissionPage from '@/views/permission/index.vue'
import { router } from '@/router/index'
import { useUserStore } from '@/store/modules/user'
import { mountWithPlugins } from '../../utils/mountWithPlugins'
import type { VueWrapper } from '@vue/test-utils'

const { initRouterMock } = vi.hoisted(() => ({ initRouterMock: vi.fn() }))

vi.mock('@/router/index', async () => {
  const { ref } = await import('vue')
  return {
    router: {
      currentRoute: ref({
        meta: { auths: ['permission:page:view', 'permission:btn:add'] },
      }),
    },
    initRouter: initRouterMock,
  }
})

const ADMIN_PERMISSIONS = ['permission:page:view', 'permission:btn:add', 'permission:btn:edit']
const VIEWER_PERMISSIONS = ['permission:page:view']

function mountPage(roles: string[], permissions: string[]) {
  return mountWithPlugins(PermissionPage, {
    initialState: { user: { roles, permissions } },
  })
}

/** 按文案精确匹配按钮（忽略首尾空白） */
function findButton(wrapper: VueWrapper, text: string) {
  const button = wrapper
    .findAll('button')
    .find(item => item.text().replace(/\s+/g, ' ').trim() === text)
  if (!button) throw new Error(`未找到按钮：${text}`)
  return button
}

/** 指令未授权时元素被置为 display:none */
function displayOf(wrapper: VueWrapper, text: string): string {
  return (findButton(wrapper, text).element as HTMLElement).style.display
}

describe('views / 权限演示页 - 管理员身份', () => {
  it('持有新增+编辑权限：指令与组件均渲染，函数式四项全部有权限', async () => {
    const { wrapper } = await mountPage(['admin'], ADMIN_PERMISSIONS)

    expect(displayOf(wrapper, 'v-perms 单值：新增')).toBe('')
    expect(displayOf(wrapper, 'v-perms 数组 AND：新增并编辑')).toBe('')
    expect(displayOf(wrapper, 'v-auth 路由声明式（读 meta.auths，与账号无关，各角色均可见）')).toBe(
      '',
    )

    const text = wrapper.text()
    expect(text).toContain('RePerms 包裹：仅持有 permission:btn:add 时渲染')
    expect(text).toContain('RePerms 数组 AND：新增且编辑')
    expect(text).toContain('ReAuth 包裹：meta.auths AND 语义（与账号无关）')
    // 函数式四项：canAdd / canEdit / canAddAndEdit / routeDeclared 均为真
    expect(text.match(/有权限/g)).toHaveLength(4)
    expect(text).not.toContain('无权限')
  })

  it('展示当前 roles 与 permissions', async () => {
    const { wrapper } = await mountPage(['admin'], ADMIN_PERMISSIONS)
    const text = wrapper.text()
    expect(text).toContain('当前 roles：')
    expect(text).toContain('当前 permissions：')
    for (const code of ADMIN_PERMISSIONS) expect(text).toContain(code)
  })
})

describe('views / 权限演示页 - 访客身份', () => {
  it('仅持页面查看权限：v-perms 隐藏、RePerms 不渲染，路由声明式与函数结果正确', async () => {
    const { wrapper } = await mountPage(['viewer'], VIEWER_PERMISSIONS)

    expect(displayOf(wrapper, 'v-perms 单值：新增')).toBe('none')
    expect(displayOf(wrapper, 'v-perms 数组 AND：新增并编辑')).toBe('none')
    // v-auth 读 meta.auths，与账号权限无关，仍然可见
    expect(displayOf(wrapper, 'v-auth 路由声明式（读 meta.auths，与账号无关，各角色均可见）')).toBe(
      '',
    )

    const text = wrapper.text()
    expect(text).not.toContain('RePerms 包裹：仅持有 permission:btn:add 时渲染')
    expect(text).not.toContain('RePerms 数组 AND：新增且编辑')
    expect(text).toContain('ReAuth 包裹：meta.auths AND 语义（与账号无关）')
    // 函数式：只有 routeDeclared 为真
    expect(text.match(/无权限/g)).toHaveLength(3)
    expect(text.match(/有权限/g)).toHaveLength(1)
  })
})

describe('views / 权限演示页 - 路由声明式无权限', () => {
  it('meta.auths 不含按钮码：v-auth 与 ReAuth 隐藏，函数式 routeDeclared 为无权限', async () => {
    router.currentRoute.value.meta.auths = ['permission:page:view']
    try {
      const { wrapper } = await mountPage(['admin'], ADMIN_PERMISSIONS)

      expect(
        displayOf(wrapper, 'v-auth 路由声明式（读 meta.auths，与账号无关，各角色均可见）'),
      ).toBe('none')
      expect(wrapper.text()).not.toContain('ReAuth 包裹：meta.auths AND 语义（与账号无关）')
      // 账号权限仍持有新增/编辑：三项为真，仅 routeDeclared 为假
      expect(wrapper.text().match(/无权限/g)).toHaveLength(1)
    } finally {
      router.currentRoute.value.meta.auths = ['permission:page:view', 'permission:btn:add']
    }
  })
})

describe('views / 权限演示页 - 切角色', () => {
  it('切到访客：写入 roles/permissions 并重算动态菜单', async () => {
    initRouterMock.mockResolvedValue(undefined)
    const { wrapper, pinia } = await mountPage(['admin'], ADMIN_PERMISSIONS)
    const store = useUserStore(pinia)

    await findButton(wrapper, '访客 viewer').trigger('click')
    await flushPromises()

    expect(store.setRoles).toHaveBeenCalledWith(['viewer'])
    expect(store.setPermissions).toHaveBeenCalledWith(['permission:page:view'])
    expect(initRouterMock).toHaveBeenCalledTimes(1)
    // 当前角色按钮切换为 primary 选中态
    expect(findButton(wrapper, '访客 viewer').classes()).toContain('ivu-btn-primary')
  })

  it('点击当前角色直接返回，不重复初始化', async () => {
    initRouterMock.mockClear()
    const { wrapper } = await mountPage(['admin'], ADMIN_PERMISSIONS)

    await findButton(wrapper, '管理员 admin').trigger('click')
    await flushPromises()

    expect(initRouterMock).not.toHaveBeenCalled()
  })

  it('重算菜单期间禁用角色按钮并提示「菜单重算中…」', async () => {
    let resolveInit!: () => void
    initRouterMock.mockImplementation(() => new Promise<void>(resolve => (resolveInit = resolve)))
    const { wrapper } = await mountPage(['admin'], ADMIN_PERMISSIONS)

    await findButton(wrapper, '访客 viewer').trigger('click')
    await nextTick()

    expect(wrapper.text()).toContain('菜单重算中…')
    expect(findButton(wrapper, '管理员 admin').attributes('disabled')).toBeDefined()
    expect(findButton(wrapper, '访客 viewer').attributes('disabled')).toBeDefined()

    resolveInit()
    await flushPromises()
    expect(wrapper.text()).not.toContain('菜单重算中…')
  })
})
