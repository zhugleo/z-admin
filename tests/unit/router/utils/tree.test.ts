/**
 * 路由树纯函数：排序、扁平化、两段式重建、层级注入与查找。
 * 这些函数决定菜单顺序与 keep-alive 结构，回归成本最高，单独锁住。
 */
import { describe, expect, it } from 'vitest'
import {
  ascending,
  buildHierarchyTree,
  filterChildrenTree,
  filterTree,
  findRouteByPath,
  formatFlatteningRoutes,
  formatTwoStageRoutes,
  getParentPaths,
} from '@/router/utils/tree'
import type { ResolvedAsyncRoute } from '@/types/permission'

/** 构造最小可用节点（id 可按需覆盖） */
function node(path: string, extra: Partial<ResolvedAsyncRoute> = {}): ResolvedAsyncRoute {
  return {
    id: path,
    path,
    name: path.replace(/\//g, '') || 'Home',
    meta: {},
    ...extra,
  } as ResolvedAsyncRoute
}

describe('router / 路由树工具', () => {
  it('ascending 按 rank 升序，并在缺失时按位置补 rank', () => {
    const routes = [
      node('/a', { meta: { rank: 3 } }),
      node('/b'),
      node('/c', { meta: { rank: 1 } }),
    ]
    const sorted = ascending(routes)
    // 缺省 rank 按「索引 + 2」补齐，与已有的 3 同分时保持原有顺序
    expect(sorted.map(r => r.path)).toEqual(['/c', '/a', '/b'])
    // 原数组不被修改
    expect(routes[0].meta.rank).toBe(3)
    expect(sorted.find(r => r.path === '/b')?.meta.rank).toBe(3)
  })

  it('ascending 把首页固定在第一位且不改其 rank', () => {
    const home = node('/', { name: 'Home', meta: { rank: 0 } })
    const sorted = ascending([node('/a', { meta: { rank: 1 } }), home])
    expect(sorted[0].path).toBe('/')
    expect(sorted[0].meta.rank).toBe(0)
  })

  it('ascending 不给有 parentId 的节点补 rank', () => {
    const sorted = ascending([node('/child', { parentId: 1 })])
    expect(sorted[0].meta.rank).toBeUndefined()
  })

  it('filterTree 递归剔除 showLink=false 的节点', () => {
    const tree = [
      node('/a', {
        children: [node('/a/1', { meta: { showLink: false } }), node('/a/2')],
      }),
      node('/b', { meta: { showLink: false } }),
    ]
    const result = filterTree(tree)
    expect(result).toHaveLength(1)
    expect(result[0].children?.map(r => r.path)).toEqual(['/a/2'])
    // 返回新树，不改原数据
    expect(tree[0].children).toHaveLength(2)
  })

  it('filterChildrenTree 裁掉没有子项的目录', () => {
    const tree = [node('/dir', { children: [] }), node('/dir2', { children: [node('/dir2/x')] })]
    expect(filterChildrenTree(tree).map(r => r.path)).toEqual(['/dir2'])
  })

  it('formatFlatteningRoutes 深度优先拍平且不丢原节点', () => {
    const tree = [
      node('/a', { children: [node('/a/1', { children: [node('/a/1/1')] })] }),
      node('/b'),
    ]
    expect(formatFlatteningRoutes(tree).map(r => r.path)).toEqual(['/a', '/a/1', '/a/1/1', '/b'])
  })

  it('formatTwoStageRoutes 把非根节点挂到根节点的 children 下', () => {
    const flat = [node('/'), node('/a'), node('/b')]
    const staged = formatTwoStageRoutes(flat)
    expect(staged).toHaveLength(1)
    expect(staged[0].path).toBe('/')
    expect(staged[0].children?.map(r => r.path)).toEqual(['/a', '/b'])
  })

  it('formatTwoStageRoutes 首个不是根节点时不产生根节点', () => {
    expect(formatTwoStageRoutes([node('/a')])).toEqual([])
  })

  it('buildHierarchyTree 注入 id/parentId 并保留已有 id', () => {
    const noId = { path: '/b', name: 'B', meta: {} } as ResolvedAsyncRoute
    const tree = [node('/a', { id: 'keep', children: [node('/a/1')] }), noId]
    const built = buildHierarchyTree(tree)
    expect(built[0].id).toBe('keep')
    expect(built[0].parentId).toBeNull()
    expect(built[0].children?.[0].parentId).toBe('keep')
    expect(built[1].id).toBe(1)
  })

  it('findRouteByPath 深度查找，未命中返回 undefined', () => {
    const tree = [node('/a', { children: [node('/a/1', { children: [node('/a/1/1')] })] })]
    expect(findRouteByPath('/a/1/1', tree)?.path).toBe('/a/1/1')
    expect(findRouteByPath('/missing', tree)).toBeUndefined()
  })

  it('getParentPaths 返回祖先链，顶级路由与未命中返回空', () => {
    const tree = [node('/a', { children: [node('/a/1', { children: [node('/a/1/1')] })] })]
    expect(getParentPaths('/a/1/1', tree)).toEqual(['/a', '/a/1'])
    expect(getParentPaths('/a', tree)).toEqual([])
    expect(getParentPaths('/nope', tree)).toEqual([])
  })
})
