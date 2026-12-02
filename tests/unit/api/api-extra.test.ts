/**
 * API 层补充边界：字典版本号判定为新鲜但缓存为空时，仍需回源拉取并写缓存。
 *
 * 说明：非 Mock 分支的主干断言由 tests/unit/api/nonMockBranch.test.ts 覆盖，
 * 本文件只补「isDictFresh 为 true 且 getDictCache 为 null」这一组合分支。
 */
import { describe, expect, it, vi } from 'vitest'

const dictUtil = vi.hoisted(() => ({
  isDictFresh: vi.fn(() => true),
  getDictCache: vi.fn(() => null),
  setDictCache: vi.fn(),
}))

vi.mock('@/utils/http/constants', async importOriginal => {
  const actual = await importOriginal<typeof import('@/utils/http/constants')>()
  return { ...actual, USE_MOCK: false }
})

const httpMock = vi.hoisted(() => ({
  get: vi.fn(),
}))

vi.mock('@/utils/http', () => ({ http: httpMock, default: vi.fn() }))

vi.mock('@/utils/dict', () => dictUtil)

import { getDictWithCache } from '@/api/dict'

describe('api/dict 缓存边界', () => {
  it('版本新鲜但无缓存：回源请求并写入缓存', async () => {
    const items = [{ dictKey: '1', dictValue: '启用' }]
    httpMock.get
      .mockResolvedValueOnce({ code: 200, message: 'ok', data: 'v3' })
      .mockResolvedValueOnce({ code: 200, message: 'ok', data: items })

    await expect(getDictWithCache({ dictType: 'sys_empty_cache' })).resolves.toEqual(items)

    expect(dictUtil.isDictFresh).toHaveBeenCalledWith('sys_empty_cache', 'v3')
    expect(dictUtil.setDictCache).toHaveBeenCalledWith('sys_empty_cache', items, 'v3')
    expect(httpMock.get).toHaveBeenCalledWith('/dict/list', { dictType: 'sys_empty_cache' })
  })
})
