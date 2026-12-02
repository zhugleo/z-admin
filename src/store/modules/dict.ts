/**
 * dict store：数据字典的版本号缓存门面
 *
 * 职责（对应 P3 T5"字典版本号缓存"）：
 * - 同一 dictCode 只发一次请求：缓存命中零请求；并发调用经 in-flight Promise
 *   去重，共享同一请求（避免首屏多组件同时取同一字典时重复发请求）
 * - 二次调用走缓存：缓存权威实现为 @/utils/dict（版本号驱动），
 *   本 store 只做门面编排，不重复维护第二份缓存，杜绝双缓存漂移
 * - 缓存可按版本号失效：invalidate 清缓存（下次调用重新查版本+拉数据）；
 *   服务端版本变化时 getDictWithCache 亦会自动失效重建
 *
 * 展示层（DictSelect / ProForm）经 getDictByCode 取数，
 * 后端 DictVO 由组件 B 的 useDictAdapter 按 ToDictItem 契约映射。
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getDictWithCache } from '@/api/dict'
import { clearDictCache, getDictCache } from '@/utils/dict'
import type { DictVO } from '@/types/api'

/** dict store（setup 写法） */
export const useDictStore = defineStore('dict', () => {
  /** 加载中的字典编码集合（供组件渲染 loading 态） */
  const loadingCodes = ref<string[]>([])

  /** in-flight 请求表（并发去重窗口；非响应式，仅编排用） */
  const inflight = new Map<string, Promise<DictVO[]>>()

  /** 是否有任意字典在加载 */
  const isLoading = computed(() => loadingCodes.value.length > 0)

  /**
   * 按字典编码取字典项：
   * 1. 缓存命中 → 直接返回（零请求）
   * 2. 并发窗口内有同 code 的在途请求 → 共享该 Promise
   * 3. 否则经 getDictWithCache 查版本号后拉取并写入缓存
   */
  function getDictByCode(dictCode: string): Promise<DictVO[]> {
    const cached = getDictCache(dictCode)
    if (cached) return Promise.resolve(cached)

    const existing = inflight.get(dictCode)
    if (existing) return existing

    const promise = loadDict(dictCode)
    inflight.set(dictCode, promise)
    return promise
  }

  /** 实际拉取：标记 loading → getDictWithCache → 收尾清理 */
  async function loadDict(dictCode: string): Promise<DictVO[]> {
    loadingCodes.value = [...loadingCodes.value, dictCode]
    try {
      return await getDictWithCache({ dictType: dictCode })
    } finally {
      loadingCodes.value = loadingCodes.value.filter(code => code !== dictCode)
      inflight.delete(dictCode)
    }
  }

  /**
   * 失效缓存：不传 dictCode 清空全部。
   * 服务端字典版本升级（如运营改了字典项）后，调用方可主动失效，
   * 下次 getDictByCode 会重新查版本并拉取最新数据。
   */
  function invalidate(dictCode?: string): void {
    clearDictCache(dictCode)
  }

  /** 强制刷新：先失效再重新拉取（绕过缓存） */
  async function refresh(dictCode: string): Promise<DictVO[]> {
    invalidate(dictCode)
    return getDictByCode(dictCode)
  }

  return {
    loadingCodes,
    isLoading,
    getDictByCode,
    invalidate,
    refresh,
  }
})

/** 兼容旧代码的 hook 入口 */
export function useDictStoreHook(): ReturnType<typeof useDictStore> {
  return useDictStore()
}
