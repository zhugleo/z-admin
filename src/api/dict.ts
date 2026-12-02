/**
 * 数据字典接口
 *
 * 提供原始查询与带版本号缓存的查询两种入口；
 * 缓存策略由 @/utils/dict 实现，同一字典版本只请求一次。
 */
import type { ApiResponse, DictQuery, DictVO } from '@/types/api'
import { getDictCache, isDictFresh, setDictCache } from '@/utils/dict'
import { http } from '@/utils/http'
import { USE_MOCK } from '@/utils/http/constants'
import { MOCK_DICT_VERSION, mockGetDict } from '../../mock/dict'

/** 按条件查询字典 */
export function getDict(query: DictQuery): Promise<ApiResponse<DictVO[]>> {
  return USE_MOCK
    ? mockGetDict(query)
    : http.get<ApiResponse<DictVO[]>, DictQuery>('/dict/list', query)
}

/** 查询字典版本号 */
export async function getDictVersion(dictType: string): Promise<string | undefined> {
  if (USE_MOCK) return MOCK_DICT_VERSION
  const response = await http.get<ApiResponse<string>, { dictType: string }>('/dict/version', {
    dictType,
  })
  return response.data
}

/** 带版本号缓存的字典查询：版本一致时直接返回缓存 */
export async function getDictWithCache(query: DictQuery): Promise<DictVO[]> {
  const dictType = query.dictType ?? ''
  const version = await getDictVersion(dictType)

  if (isDictFresh(dictType, version)) {
    const cached = getDictCache(dictType)
    if (cached) return cached
  }

  const response = await getDict(query)
  setDictCache(dictType, response.data, version ?? '')
  return response.data
}
