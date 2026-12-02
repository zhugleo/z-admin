/**
 * 全局字典加载单例 —— 组件层统一字典入口（DictSelect / ProTable 字典列渲染共用）。
 *
 * - 复用 useDictAdapter（P2 冻结的 DictVO → DictItem 映射层），不重复造轮子；
 * - fetcher 注入 data 层 getDictWithCache，对接字典版本号缓存（同版本只请求一次）；
 * - reactive Map 承载已加载项，组件 render 期间读取可建立响应式依赖，
 *   字典异步到达后表格单元格自动重渲染。
 */
import { reactive } from 'vue'
import { useDictAdapter } from './useDictAdapter'
import { getDictWithCache } from '@/api/dict'
import type { DictItem } from '@/types/components'

/** 已加载字典项容器（reactive Map，key 为 dictCode/dictType） */
const dictItemMap = reactive(new Map<string, DictItem[]>())

/** 防并发去重：同一 dictCode 的加载请求只发一次 */
const pendingCodes = new Set<string>()

const dictAdapter = useDictAdapter({
  fetcher: dictCode => getDictWithCache({ dictType: dictCode }),
})

/**
 * 触发字典加载（幂等）：已加载或加载中直接跳过。
 * 结果写入 reactive Map，读取方通过 getDictItems 建立响应式依赖。
 */
export function loadDictItems(dictCode: string): void {
  if (!dictCode || pendingCodes.has(dictCode) || dictItemMap.has(dictCode)) return
  pendingCodes.add(dictCode)
  dictAdapter
    .load(dictCode)
    .then(items => {
      dictItemMap.set(dictCode, items)
    })
    .catch(error => {
      console.warn(`[dictLoader] 字典 "${dictCode}" 加载失败`, error)
    })
    .finally(() => {
      pendingCodes.delete(dictCode)
    })
}

/**
 * 读取字典项（响应式）：未加载完成返回空数组。
 * 在组件 render 中调用会建立响应式依赖，加载完成后自动重渲染。
 */
export function getDictItems(dictCode: string): DictItem[] {
  return dictItemMap.get(dictCode) ?? []
}

/** 按 value 查找字典项 label；未命中回退为原值的字符串形式 */
export function matchDictLabel(dictCode: string, value: unknown): string {
  const items = getDictItems(dictCode)
  const hit = items.find(item => String(item.value) === String(value))
  return hit ? hit.label : value === null || value === undefined ? '' : String(value)
}

/** 判断字典是否已在加载或已加载（用于 DictSelect loading 态） */
export function isDictPending(dictCode: string): boolean {
  return pendingCodes.has(dictCode)
}
