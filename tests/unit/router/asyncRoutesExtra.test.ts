/**
 * 动态路由映射与页面级角色过滤的补充分支：
 * - 子路由缺 redirect / name 时的兜底补齐
 * - 组件表未命中时 component 留空（页面由 frameSrc / 兜底容器渲染）
 * - 角色白名单缺省视为公开、showLink:false 的项保留给 filterTree、目录子项被裁空后整条目录消失
 */
import { describe, expect, it } from 'vitest'
import { addAsyncRoutes } from '@/router/utils/asyncRoutes'
import { filterNoPermissionTree, isOneOfArray } from '@/router/utils/permission'
import type { AsyncRouteDTO, ResolvedAsyncRoute } from '@/types/permission'

/** import.meta.glob 产物替身：键为相对视图路径 */
const modules: Record<string, () => Promise<unknown>> = {
  '../views/system/user/index.vue': () => Promise.resolve({}),
}

const dto = (over: Partial<AsyncRouteDTO>): AsyncRouteDTO => ({
  id: 1,
  path: '/demo',
  name: 'Demo',
  meta: { title: '演示' },
  ...over,
})

const resolved = (over: Partial<ResolvedAsyncRoute>): ResolvedAsyncRoute => ({
  id: 1,
  path: '/demo',
  name: 'Demo',
  meta: { title: '演示' },
  ...over,
})

describe('addAsyncRoutes / 兜底规则', () => {
  it('子路由缺 redirect 与 name 时取首个子项补齐，父级 name 加 Parent 后缀', () => {
    const tree = addAsyncRoutes(
      [
        dto({
          path: '/system',
          name: '',
          component: 'system',
          children: [
            dto({
              id: 2,
              path: '/system/user',
              name: 'SystemUser',
              component: 'system/user/index',
            }),
          ],
        }),
      ],
      modules,
    )

    const [route] = tree
    expect(route.redirect).toBe('/system/user')
    expect(route.name).toBe('SystemUserParent')
    expect(route.meta.backstage).toBe(true)
    expect(route.children?.[0].component).toBeTypeOf('function')
  })

  it('缺少 component 时按 path 匹配，仍匹配不到则 component 留空', () => {
    const [matched, unmatched] = addAsyncRoutes(
      [dto({ path: '/system/user/index', name: 'UserIndex' }), dto({ id: 2, path: '/nowhere' })],
      modules,
    )

    expect(matched.component).toBeTypeOf('function')
    expect(unmatched.component).toBeUndefined()
  })

  it('已有 redirect / name 时不被覆盖', () => {
    const [route] = addAsyncRoutes(
      [
        dto({
          path: '/system',
          name: 'System',
          redirect: '/system/role',
          children: [dto({ id: 2, path: '/system/user', name: 'SystemUser' })],
        }),
      ],
      modules,
    )

    expect(route.redirect).toBe('/system/role')
    expect(route.name).toBe('System')
  })
})

describe('页面级角色过滤 / 补充分支', () => {
  it('角色白名单缺省或为空时视为不限制', () => {
    expect(isOneOfArray(undefined, ['admin'])).toBe(true)
    expect(isOneOfArray([], ['admin'])).toBe(true)
    expect(isOneOfArray(['ops'], ['admin'])).toBe(false)
  })

  it('超管跳过角色过滤，showLink:false 的项留给 filterTree 处理', () => {
    const tree = filterNoPermissionTree(
      [
        resolved({ name: 'Admin', path: '/admin', meta: { title: '管理', roles: ['admin'] } }),
        resolved({
          id: 2,
          name: 'Hidden',
          path: '/hidden',
          meta: { title: '隐藏', showLink: false, roles: ['nobody'] },
        }),
      ],
      ['*:*:*'],
    )

    expect(tree.map(route => route.name)).toEqual(['Admin'])
  })

  it('普通角色下子项被全部过滤的目录整体裁掉', () => {
    const tree = filterNoPermissionTree(
      [
        resolved({
          path: '/system',
          name: 'System',
          meta: { title: '系统管理', roles: ['admin'] },
          children: [
            resolved({ id: 2, name: 'SystemUser', path: '/system/user', meta: { title: '用户' } }),
          ],
        }),
        resolved({ id: 3, name: 'SystemRole', path: '/system-role', meta: { title: '角色' } }),
      ],
      ['ops'],
    )

    expect(tree.map(route => route.name)).toEqual(['SystemRole'])
  })

  it('目录自身有权限时保留其可见子项', () => {
    const tree = filterNoPermissionTree(
      [
        resolved({
          path: '/system',
          name: 'System',
          meta: { title: '系统管理' },
          children: [
            resolved({
              id: 2,
              name: 'SystemUser',
              path: '/system/user',
              meta: { title: '用户', roles: ['ops'] },
            }),
            resolved({
              id: 3,
              name: 'SystemRole',
              path: '/system/role',
              meta: { title: '角色', roles: ['admin'] },
            }),
          ],
        }),
      ],
      ['ops'],
    )

    expect(tree).toHaveLength(1)
    expect(tree[0].children?.map(child => child.name)).toEqual(['SystemUser'])
  })
})
