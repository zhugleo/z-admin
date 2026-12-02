/**
 * store 与 adapter 的边角分支：
 * - permission store：带 rank 的排序、cacheOperate 的双参数与对象两种入参
 * - useDictAdapter：字段缺省时的兜底映射、未注入 fetcher 的降级、命中本地缓存不再请求
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePermissionStore } from '@/store/modules/permission'
import { mapDictVoToItem, useDictAdapter } from '@/components/shared/useDictAdapter'
import type { RouteVO } from '@/types/api'
import type { DictVO } from '@/types/api'

const route = (over: Partial<RouteVO>): RouteVO => ({
  path: '/demo',
  name: 'Demo',
  meta: { title: '演示' },
  ...over,
})

describe('permission store / 边角分支', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('按声明的 rank 升序排序，未声明 rank 的按 0 处理', () => {
    const store = usePermissionStore()
    store.handleWholeMenus([
      route({ path: '/no-rank', name: 'NoRank' }),
      route({ path: '/late', name: 'Late', meta: { title: '靠后', rank: 9 } }),
      route({ path: '/early', name: 'Early', meta: { title: '靠前', rank: 1 } }),
    ])

    expect(store.wholeMenus.map(item => item.name)).toEqual(['NoRank', 'Early', 'Late'])
  })

  it('cacheOperate 支持双参数形式与对象形式', () => {
    const store = usePermissionStore()

    store.cacheOperate('add', 'UserList')
    expect(store.cachePageList).toEqual(['UserList'])

    // 双参数形式缺省 name 时按空名处理，不写入
    store.cacheOperate('add')
    expect(store.cachePageList).toEqual(['UserList'])

    store.cacheOperate({ mode: 'delete', name: 'UserList' })
    expect(store.cachePageList).toEqual([])
  })
})

describe('useDictAdapter / 边角分支', () => {
  it('字典项缺字段时用 dictCode 兜底，并递归映射子项', () => {
    const item = mapDictVoToItem({
      dictCode: 'root',
      children: [{ dictCode: 'child' }],
    } as DictVO)

    expect(item.value).toBe('root')
    expect(item.label).toBe('root')
    expect(item.children?.[0].label).toBe('child')
  })

  it('未注入 fetcher 时告警并返回空数组', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { load } = useDictAdapter()

    await expect(load('sys_status')).resolves.toEqual([])
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('同一字典第二次读取命中缓存，不再调用 fetcher', async () => {
    const fetcher = vi.fn(() => Promise.resolve([{ dictValue: 1, dictLabel: '启用' } as DictVO]))
    const { load, loading } = useDictAdapter({ fetcher })

    const first = await load('sys_status')
    const second = await load('sys_status')

    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(second).toEqual(first)
    expect(loading.value).toBe(false)
  })
})
