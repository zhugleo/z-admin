/**
 * 字典缓存工具（版本号驱动）
 *
 * 按 dictCode 缓存字典项与服务端版本号；版本一致时直接使用缓存，
 * 避免重复请求。纯函数模块，不依赖 store / api。
 */
import type { DictVO } from '@/types/api'

/** 单条缓存记录 */
interface DictCacheEntry {
  /** 服务端字典版本号 */
  version: string
  /** 字典项 */
  items: DictVO[]
  /** 写入时间戳 */
  updatedAt: number
}

/** 内存缓存表（进程内单例） */
const dictCache = new Map<string, DictCacheEntry>()

/** 读取缓存的字典项；未命中返回 undefined */
export function getDictCache(dictCode: string): DictVO[] | undefined {
  return dictCache.get(dictCode)?.items
}

/** 写入缓存（同时记录版本号） */
export function setDictCache(dictCode: string, items: DictVO[], version: string): void {
  dictCache.set(dictCode, { version, items, updatedAt: Date.now() })
}

/** 清除指定字典缓存；不传 dictCode 则清空全部 */
export function clearDictCache(dictCode?: string): void {
  if (dictCode === undefined) dictCache.clear()
  else dictCache.delete(dictCode)
}

/** 读取缓存版本号 */
export function getDictVersion(dictCode: string): string | undefined {
  return dictCache.get(dictCode)?.version
}

/**
 * 缓存是否仍然新鲜（版本号一致）
 *
 * 服务端未返回版本号时视为无版本管理，返回 false（强制拉取）。
 */
export function isDictFresh(dictCode: string, serverVersion: string | undefined): boolean {
  if (!serverVersion) return false
  return getDictVersion(dictCode) === serverVersion
}
