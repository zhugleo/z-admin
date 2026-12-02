import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import { storageLocal } from '@/utils/storage'
import type { MultiTag } from '@/types/store'
import type { RouteVO } from '@/types/api'

const TAGS_CACHE_KEY = 'z-admin-tags'

function tag(path: string, fixed = false, affix = false): MultiTag {
  return { path, name: path.slice(1), meta: { fixedTag: fixed, affix } }
}

function route(name: string, fixed = false, children?: RouteVO[]): RouteVO {
  return { id: name, name, path: `/${name}`, meta: { fixedTag: fixed }, children }
}

function paths(tags: MultiTag[]): string[] {
  return tags.map(item => item.path)
}

describe('multiTags store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('addTag 新增并按 path 去重', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.addTag(tag('/home'))
    expect(store.multiTags).toHaveLength(1)
  })

  it('closeTag 按 path 关闭', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.addTag(tag('/user'))
    store.closeTag('/home')
    expect(paths(store.multiTags)).toEqual(['/user'])
  })

  it('closeOtherTags 保留指定与固定标签', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.addTag(tag('/user', true))
    store.addTag(tag('/other'))
    store.closeOtherTags('/home')
    expect(paths(store.multiTags).sort()).toEqual(['/home', '/user'])
  })

  it('closeAllTags 仅保留固定标签', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.addTag(tag('/user', true))
    store.closeAllTags()
    expect(paths(store.multiTags)).toEqual(['/user'])
  })

  it('pinTag 切换固定标记', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.pinTag('/home', true)
    expect(store.multiTags[0]?.meta.fixedTag).toBe(true)
    store.pinTag('/home', false)
    expect(store.multiTags[0]?.meta.fixedTag).toBe(false)
  })

  it('updateTag 局部更新字段', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.updateTag('/home', { name: 'Dashboard' })
    expect(store.multiTags[0]?.name).toBe('Dashboard')
  })

  it('moveTag 重排，越界索引被忽略', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/a'))
    store.addTag(tag('/b'))
    store.moveTag(0, 1)
    expect(paths(store.multiTags)).toEqual(['/b', '/a'])
    store.moveTag(-1, 1)
    expect(paths(store.multiTags)).toEqual(['/b', '/a'])
  })

  it('refreshTag 命中项被重建为新对象', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    const before = store.multiTags[0]
    store.refreshTag('/home')
    expect(store.multiTags[0]).not.toBe(before)
    expect(store.multiTags[0]).toEqual(before)
  })

  it('setMultiTagsCache 控制本地持久化', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/home'))
    store.setMultiTagsCache(true)
    expect(storageLocal.getItem(TAGS_CACHE_KEY)).toHaveLength(1)
    store.setMultiTagsCache(false)
    expect(storageLocal.getItem(TAGS_CACHE_KEY)).toBeNull()
  })

  it('syncWithRoutes 移除失效标签并补入固定标签', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/stale'))
    store.addTag(tag('/home'))
    store.syncWithRoutes([route('home'), route('fixed', true)])
    expect(paths(store.multiTags).sort()).toEqual(['/fixed', '/home'])
  })

  it('常驻标签固定在首位，晚加入也不被普通标签顶掉', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/a'))
    store.addTag(tag('/b'))
    store.addTag(tag('/welcome', true, true))
    expect(paths(store.multiTags)).toEqual(['/welcome', '/a', '/b'])
  })

  it('常驻标签不可关闭、不可取消固定', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/welcome', true, true))
    store.closeTag('/welcome')
    expect(paths(store.multiTags)).toEqual(['/welcome'])
    store.pinTag('/welcome', false)
    expect(store.multiTags[0]?.meta.fixedTag).toBe(true)
  })

  it('closeOtherTags / closeAllTags 保留常驻标签', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/a'))
    store.addTag(tag('/welcome', true, true))
    store.addTag(tag('/b'))
    store.closeOtherTags('/b')
    expect(paths(store.multiTags)).toEqual(['/welcome', '/b'])
    store.closeAllTags()
    expect(paths(store.multiTags)).toEqual(['/welcome'])
  })

  it('moveTag 不能移动常驻标签，也不能把普通标签排到它前面', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/welcome', true, true))
    store.addTag(tag('/a'))
    store.addTag(tag('/b'))
    store.moveTag(0, 2)
    expect(paths(store.multiTags)).toEqual(['/welcome', '/a', '/b'])
    store.moveTag(2, 0)
    expect(paths(store.multiTags)).toEqual(['/welcome', '/b', '/a'])
  })

  it('取消固定后关闭再打开，不会回到路由默认的固定态', () => {
    const store = useMultiTagsStore()
    // /user 的路由 meta 默认 fixedTag: true（对应 mock 里的用户管理）
    store.addTag(tag('/user', true))
    store.pinTag('/user', false)
    store.closeTag('/user')
    store.addTag(tag('/user', true))
    expect(store.multiTags[0]?.meta.fixedTag).toBe(false)
  })

  it('重新固定会撤销「取消固定」覆盖', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/user', true))
    store.pinTag('/user', false)
    store.pinTag('/user', true)
    store.closeTag('/user')
    store.addTag(tag('/user', true))
    expect(store.multiTags[0]?.meta.fixedTag).toBe(true)
  })

  it('syncWithRoutes 补入固定路由时尊重取消固定名单', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/user', true))
    store.pinTag('/user', false)
    store.closeTag('/user')
    store.syncWithRoutes([route('user', true)])
    expect(paths(store.multiTags)).toEqual(['/user'])
    expect(store.multiTags[0]?.meta.fixedTag).toBe(false)
  })

  it('取消固定名单持久化，重建 store 后依旧生效', () => {
    const store = useMultiTagsStore()
    store.addTag(tag('/user', true))
    store.pinTag('/user', false)
    // 模拟刷新：标签缓存未开启（标签丢失），只剩用户偏好
    setActivePinia(createPinia())
    const fresh = useMultiTagsStore()
    fresh.addTag(tag('/user', true))
    expect(fresh.multiTags[0]?.meta.fixedTag).toBe(false)
  })
})
