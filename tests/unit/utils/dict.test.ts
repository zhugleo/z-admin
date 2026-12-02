import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearDictCache,
  getDictCache,
  getDictVersion,
  isDictFresh,
  setDictCache,
} from '@/utils/dict'
import type { DictVO } from '@/types/api'

const items: DictVO[] = [
  { dictCode: 'yes', dictLabel: '是', dictValue: '1' },
  { dictCode: 'no', dictLabel: '否', dictValue: '0' },
]

describe('dict 缓存', () => {
  beforeEach(() => clearDictCache())

  it('未写入时读取返回 undefined', () => {
    expect(getDictCache('sys_yes_no')).toBeUndefined()
    expect(getDictVersion('sys_yes_no')).toBeUndefined()
  })

  it('写入后可读回字典项与版本号', () => {
    setDictCache('sys_yes_no', items, 'v1')
    expect(getDictCache('sys_yes_no')).toEqual(items)
    expect(getDictVersion('sys_yes_no')).toBe('v1')
  })

  it('isDictFresh：服务端未返回版本时视为不新鲜', () => {
    setDictCache('sys_yes_no', items, 'v1')
    expect(isDictFresh('sys_yes_no', undefined)).toBe(false)
  })

  it('isDictFresh：版本一致为 true，不一致为 false', () => {
    setDictCache('sys_yes_no', items, 'v1')
    expect(isDictFresh('sys_yes_no', 'v1')).toBe(true)
    expect(isDictFresh('sys_yes_no', 'v2')).toBe(false)
  })

  it('clearDictCache 可清除指定项或全部', () => {
    setDictCache('a', items, 'v1')
    setDictCache('b', items, 'v2')

    clearDictCache('a')
    expect(getDictCache('a')).toBeUndefined()
    expect(getDictCache('b')).toEqual(items)

    clearDictCache()
    expect(getDictCache('b')).toBeUndefined()
  })
})
