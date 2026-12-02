/**
 * 本地存储封装（js-cookie + localStorage / sessionStorage）
 *
 * base 层工具，不依赖 store / router / api。统一 JSON 序列化，
 * 读取失败时回退原始字符串，避免脏数据导致启动崩溃。
 */
import { STORAGE_NAMESPACE } from './http/constants'

/** 存储适配器最小接口（localStorage / sessionStorage 均满足） */
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'clear'>

/** 同步存储包装器 */
export interface StorageWrapper {
  /** 读取并反序列化，不存在返回 null */
  getItem<T>(key: string): T | null
  /** 序列化并写入 */
  setItem<T>(key: string, value: T): void
  /** 删除指定 key */
  removeItem(key: string): void
  /** 清空当前存储 */
  clear(): void
}

/** 创建存储包装器 */
function createStorageWrapper(storage: StorageLike): StorageWrapper {
  return {
    getItem<T>(key: string): T | null {
      const raw = storage.getItem(key)
      if (raw === null) return null
      try {
        return JSON.parse(raw) as T
      } catch {
        return raw as T
      }
    },
    setItem<T>(key: string, value: T): void {
      storage.setItem(key, JSON.stringify(value))
    },
    removeItem(key: string): void {
      storage.removeItem(key)
    },
    clear(): void {
      storage.clear()
    },
  }
}

/** 本地持久化存储（localStorage） */
export const storageLocal: StorageWrapper = createStorageWrapper(localStorage)

/** 会话级存储（sessionStorage） */
export const storageSession: StorageWrapper = createStorageWrapper(sessionStorage)

/** 带环境隔离的命名空间前缀，避免多环境本地数据串味 */
export function responsiveStorageNameSpace(): string {
  const env = import.meta.env.VITE_ENV_NAME ?? 'dev'
  return `${STORAGE_NAMESPACE}-${env}-`
}
