/**
 * Iconify 适配层 —— 直接消费 Iconify 官方 icons.json 格式，零外部依赖。
 *
 * 离线优先：`../iconsets/*.json` 下的图标集在构建期自动注册（打进产物，运行时零请求）。
 * 只有显式开启 VITE_ICON_REMOTE=true 时才会回落到 api.iconify.design 拉取，
 * 拉到的结果会写 localforage 做持久缓存，二次访问断网可用。
 */
import { parseSvgContent, sanitizeSvgBody, type SvgContent } from './svg'

/** Iconify 图标集合的最小结构（官方 icons.json 的子集） */
export interface IconifyCollection {
  prefix: string
  width?: number
  height?: number
  icons: Record<string, { body: string; width?: number; height?: number }>
}

export interface IconifyIcon {
  body: string
  width: number
  height: number
}

const registry = new Map<string, IconifyIcon>()
const remoteMemory = new Map<string, string>()

const cacheKey = (prefix: string, name: string): string => `${prefix}:${name}`

/** 注册一个图标集合（离线集合在模块加载时自动调用，业务也可手动注册） */
export function addIconifyCollection(collection: IconifyCollection): void {
  if (!collection?.prefix || !collection.icons) return
  const width = collection.width ?? 24
  const height = collection.height ?? 24
  Object.entries(collection.icons).forEach(([name, icon]) => {
    if (!icon?.body) return
    registry.set(cacheKey(collection.prefix, name), {
      body: sanitizeSvgBody(icon.body),
      width: icon.width ?? width,
      height: icon.height ?? height,
    })
  })
}

/** 取已注册的 Iconify 图标；未注册返回 null */
export function getIconifyIcon(prefix: string, name: string): IconifyIcon | null {
  return registry.get(cacheKey(prefix, name)) ?? null
}

/** 已注册图标名（可选按集合过滤），供调试面板展示 */
export function iconifyNames(prefix?: string): string[] {
  return [...registry.keys()].filter(key => (prefix ? key.startsWith(`${prefix}:`) : true)).sort()
}

/** 是否允许远程拉取图标（默认关闭，保证内网/断网环境行为一致） */
export function isRemoteEnabled(): boolean {
  const env = import.meta.env as unknown as Record<string, string | undefined>
  return env.VITE_ICON_REMOTE === 'true'
}

/**
 * 远程加载单个图标。
 * 离线时返回 null，调用方按占位处理，不抛错、不阻塞渲染。
 */
export async function loadRemoteIcon(prefix: string, name: string): Promise<SvgContent | null> {
  if (!isRemoteEnabled()) return null
  const key = cacheKey(prefix, name)

  let raw = remoteMemory.get(key) ?? (await readPersisted(key))
  if (!raw) {
    const response = await fetch(`https://api.iconify.design/${prefix}/${name}.svg`).catch(
      () => null,
    )
    if (!response?.ok) return null
    raw = await response.text()
    if (!raw) return null
    remoteMemory.set(key, raw)
    void persist(key, raw)
  }
  return parseSvgContent(raw)
}

const STORAGE_PREFIX = 're-icon:'

async function readPersisted(key: string): Promise<string | null> {
  try {
    const { default: localforage } = await import('localforage')
    return await localforage.getItem<string>(`${STORAGE_PREFIX}${key}`)
  } catch {
    return null
  }
}

async function persist(key: string, value: string): Promise<void> {
  try {
    const { default: localforage } = await import('localforage')
    await localforage.setItem(`${STORAGE_PREFIX}${key}`, value)
  } catch {
    // 无 IndexedDB 的环境（SSR / 测试）直接放弃持久化，不影响本次渲染
  }
}

// 构建期自动注册 iconsets 目录下的全部离线图标集
const sets = import.meta.glob<IconifyCollection>('../iconsets/*.json', {
  eager: true,
  import: 'default',
})
Object.values(sets).forEach(addIconifyCollection)
