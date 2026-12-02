import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDictStore, useDictStoreHook } from '@/store/modules/dict'
import { clearDictCache, setDictCache } from '@/utils/dict'
import type { DictVO } from '@/types/api'

const items: DictVO[] = [
  { dictCode: '0', dictLabel: '正常', dictValue: 0 },
  { dictCode: '1', dictLabel: '停用', dictValue: 1 },
]

/** 计数 getDictWithCache 调用次数（验证"同一 dictCode 只发一次请求"） */
const { getDictWithCacheMock } = vi.hoisted(() => ({
  getDictWithCacheMock: vi.fn<(query: { dictType?: string }) => Promise<DictVO[]>>(),
}))

vi.mock('@/api/dict', () => ({
  getDictWithCache: (query: { dictType?: string }) => getDictWithCacheMock(query),
}))

/** 默认实现：模拟真实 getDictWithCache 语义——拉取并写入版本号缓存 */
function applyDefaultImpl(): void {
  getDictWithCacheMock.mockImplementation(async query => {
    setDictCache(query.dictType ?? '', items, 'v1')
    return items
  })
}

/** 可控的延迟拉取：用于断言并发去重与 loading 态 */
let releaseLoad: (() => void) | null = null
const getDictWithCacheDeferred = vi.fn(
  () =>
    new Promise<DictVO[]>(resolve => {
      releaseLoad = () => resolve(items)
    }),
)

describe('dict store（版本号缓存门面）', () => {
  beforeEach(() => {
    clearDictCache()
    getDictWithCacheMock.mockReset()
    applyDefaultImpl()
    getDictWithCacheDeferred.mockClear()
    releaseLoad = null
    setActivePinia(createPinia())
  })

  it('缓存未命中时经 getDictWithCache 拉取', async () => {
    const store = useDictStore()
    const result = await store.getDictByCode('sys_normal_disable')
    expect(result).toEqual(items)
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(1)
    expect(getDictWithCacheMock).toHaveBeenCalledWith({ dictType: 'sys_normal_disable' })
  })

  it('二次调用走缓存：不再触发请求', async () => {
    const store = useDictStore()
    await store.getDictByCode('sys_normal_disable')
    await store.getDictByCode('sys_normal_disable')
    await store.getDictByCode('sys_normal_disable')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(1)
  })

  it('预置缓存后调用直接命中，零请求', async () => {
    setDictCache('sys_yes_no', items, 'v1')
    const store = useDictStore()
    const result = await store.getDictByCode('sys_yes_no')
    expect(result).toEqual(items)
    expect(getDictWithCacheMock).not.toHaveBeenCalled()
  })

  it('并发调用共享同一次请求（in-flight 去重）', async () => {
    getDictWithCacheMock.mockImplementation(getDictWithCacheDeferred)
    const store = useDictStore()

    const all = Promise.all([
      store.getDictByCode('sys_normal_disable'),
      store.getDictByCode('sys_normal_disable'),
      store.getDictByCode('sys_normal_disable'),
    ])

    // 并发窗口内仅一次请求，且共享同一在途 Promise
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(1)
    expect(releaseLoad).not.toBeNull()

    releaseLoad?.()
    const [a, b, c] = await all
    expect(a).toEqual(items)
    expect(b).toEqual(items)
    expect(c).toEqual(items)
  })

  it('加载期间 loadingCodes 包含该编码，结束后清空', async () => {
    getDictWithCacheMock.mockImplementation(getDictWithCacheDeferred)
    const store = useDictStore()

    const pending = store.getDictByCode('sys_normal_disable')
    expect(store.loadingCodes).toEqual(['sys_normal_disable'])
    expect(store.isLoading).toBe(true)

    releaseLoad?.()
    await pending
    expect(store.loadingCodes).toEqual([])
    expect(store.isLoading).toBe(false)
  })

  it('invalidate 后再调用会重新拉取（按版本号失效入口）', async () => {
    const store = useDictStore()
    await store.getDictByCode('sys_normal_disable')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(1)

    store.invalidate('sys_normal_disable')
    await store.getDictByCode('sys_normal_disable')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(2)
  })

  it('invalidate 无参清空全部字典缓存', async () => {
    const store = useDictStore()
    await store.getDictByCode('sys_normal_disable')
    await store.getDictByCode('sys_yes_no')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(2)

    store.invalidate()
    await store.getDictByCode('sys_normal_disable')
    await store.getDictByCode('sys_yes_no')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(4)
  })

  it('refresh 强制绕过缓存重新拉取', async () => {
    const store = useDictStore()
    await store.getDictByCode('sys_normal_disable')
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(1)

    const refreshed = await store.refresh('sys_normal_disable')
    expect(refreshed).toEqual(items)
    expect(getDictWithCacheMock).toHaveBeenCalledTimes(2)
  })

  it('useDictStoreHook 与 useDictStore 返回同一实例', () => {
    expect(useDictStoreHook()).toBe(useDictStore())
  })
})
