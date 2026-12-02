/**
 * useDictAdapter —— 后端 DictVO 与展示层 DictItem 的适配层（P1 裁决的两层分离）。
 *
 * 映射规则（见 docs/guide/contract.md §7、src/types/api.d.ts 的 ToDictItem）：
 * - dictValue → value
 * - dictLabel → label
 * - dictCode / dictType 仅作缓存 key 与归类，不进入展示层
 *
 * 数据层不导出 DictItem 别名；展示层唯一来源为 src/types/components.ts 的 DictItem。
 * 本 composable 只负责"转换 + 缓存 + 注入式加载"，不直接 import data 层的 getDict，
 * 避免组件层反向耦合尚未落盘的具体 API（加载器由调用方注入，P2 联调时接入）。
 */
import { ref } from 'vue'
import type { DictVO } from '@/types/api'
import type { DictItem } from '@/types/components'

/** 字典加载器：由调用方注入（通常来自 data 层 getDict / dictCache） */
export type DictFetcher = (dictCode: string) => Promise<DictVO[]>

/**
 * 单条 DictVO → 展示层 DictItem 的纯映射函数。
 * value/label 优先取 dictValue/dictLabel，缺失时以 dictCode 兜底；children 递归映射。
 */
export function mapDictVoToItem(vo: DictVO): DictItem {
  return {
    value: vo.dictValue ?? vo.dictCode,
    label: vo.dictLabel ?? vo.dictCode,
    disabled: vo.disabled,
    children: vo.children?.map(mapDictVoToItem),
  }
}

/** 批量映射 */
export function mapDictVoList(items: readonly DictVO[]): DictItem[] {
  return items.map(mapDictVoToItem)
}

export interface UseDictAdapterOptions {
  /** 远程字典加载器，注入后 load() 可用；未注入时 load() 只 warn 并返回空数组 */
  fetcher?: DictFetcher
}

/** useDictAdapter 返回值 */
export interface UseDictAdapterReturn {
  /** 远程加载并按 dictCode 缓存；同一 dictCode 只请求一次 */
  load: (dictCode: string) => Promise<DictItem[]>
  /** 纯批量映射（不走网络、不缓存） */
  fromVoList: (items: readonly DictVO[]) => DictItem[]
  /** 读取当前缓存；无缓存返回 undefined */
  getCache: (dictCode: string) => DictItem[] | undefined
  /** 以 dictCode 为 key 的缓存容器（只读消费） */
  cache: ReadonlyMap<string, DictItem[]>
  /** 加载中状态 */
  loading: ReturnType<typeof ref<boolean>>
}

/**
 * 字典适配 composable。
 *
 * @example
 * ```ts
 * const { load } = useDictAdapter({ fetcher: code => getDict(code) })
 * const options = await load('sys_user_status')
 * ```
 */
export function useDictAdapter(options: UseDictAdapterOptions = {}): UseDictAdapterReturn {
  const cache = new Map<string, DictItem[]>()
  const loading = ref(false)

  async function load(dictCode: string): Promise<DictItem[]> {
    const cached = cache.get(dictCode)
    if (cached) return cached

    if (!options.fetcher) {
      console.warn(`[useDictAdapter] 未注入 fetcher，无法加载字典 "${dictCode}"，返回空数组`)
      return []
    }

    loading.value = true
    try {
      const vos = await options.fetcher(dictCode)
      const items = mapDictVoList(vos)
      cache.set(dictCode, items)
      return items
    } finally {
      loading.value = false
    }
  }

  function getCache(dictCode: string): DictItem[] | undefined {
    return cache.get(dictCode)
  }

  return {
    load,
    fromVoList: mapDictVoList,
    getCache,
    cache,
    loading,
  }
}
