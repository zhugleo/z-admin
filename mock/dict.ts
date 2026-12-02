/**
 * 数据字典 Mock 数据
 */
import type { ApiResponse, DictVO, DictQuery } from '@/types/api'
import { mockDelay, mockOk } from './index'

/** 字典版本号（用于验证字典缓存二次请求走缓存） */
export const MOCK_DICT_VERSION = 'v1'

/** 内置字典库：dictCode → 字典项列表 */
const dictStore: Record<string, DictVO[]> = {
  sys_normal_disable: [
    { dictCode: '0', dictLabel: '正常', dictValue: 0, sort: 1, disabled: false },
    { dictCode: '1', dictLabel: '停用', dictValue: 1, sort: 2, disabled: false },
  ],
  sys_yes_no: [
    { dictCode: 'Y', dictLabel: '是', dictValue: 'Y', sort: 1 },
    { dictCode: 'N', dictLabel: '否', dictValue: 'N', sort: 2 },
  ],
}

/** 模拟按类型查询字典 */
export function mockGetDict(query: DictQuery): Promise<ApiResponse<DictVO[]>> {
  const code = query.dictType ?? ''
  const items = dictStore[code] ?? []
  const keyword = query.keyword?.trim()
  const filtered = keyword
    ? items.filter(item => `${item.dictLabel ?? ''}${item.dictCode}`.includes(keyword))
    : items
  return mockDelay(mockOk(filtered))
}
