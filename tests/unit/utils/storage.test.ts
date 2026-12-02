import { beforeEach, describe, expect, it } from 'vitest'
import { responsiveStorageNameSpace, storageLocal, storageSession } from '@/utils/storage'

describe('storageLocal 本地持久化', () => {
  beforeEach(() => localStorage.clear())

  it('对象写入后可读回', () => {
    const value = { token: 'abc', roles: ['admin'] }
    storageLocal.setItem('profile', value)
    expect(storageLocal.getItem<typeof value>('profile')).toEqual(value)
  })

  it('数字与布尔值可正确序列化', () => {
    storageLocal.setItem('count', 42)
    storageLocal.setItem('flag', false)
    expect(storageLocal.getItem('count')).toBe(42)
    expect(storageLocal.getItem('flag')).toBe(false)
  })

  it('非 JSON 原始字符串读取时回退为原值', () => {
    localStorage.setItem('raw', 'plain-text')
    expect(storageLocal.getItem('raw')).toBe('plain-text')
  })

  it('不存在的 key 返回 null', () => {
    expect(storageLocal.getItem('missing')).toBeNull()
  })

  it('removeItem 与 clear 生效', () => {
    storageLocal.setItem('a', 1)
    storageLocal.setItem('b', 2)
    storageLocal.removeItem('a')
    expect(storageLocal.getItem('a')).toBeNull()
    expect(storageLocal.getItem('b')).toBe(2)
    storageLocal.clear()
    expect(storageLocal.getItem('b')).toBeNull()
  })
})

describe('storageSession 会话级存储', () => {
  beforeEach(() => sessionStorage.clear())

  it('与 localStorage 相互隔离', () => {
    storageSession.setItem('session-only', 'yes')
    expect(storageSession.getItem('session-only')).toBe('yes')
    expect(storageLocal.getItem('session-only')).toBeNull()
  })
})

describe('responsiveStorageNameSpace', () => {
  it('返回带环境名的命名空间前缀', () => {
    const name = responsiveStorageNameSpace()
    expect(name).toMatch(/^z-admin-.+-$/)
  })
})
