/**
 * 内置 SVG 图标集 —— 工程自有图形（不在 view-ui-plus 字体里的那些）。
 *
 * 新增图标：把 .svg 丢进 ../svg/，文件名即图标名，`icon="local/文件名"` 或裸名直接可用，
 * 构建期经 import.meta.glob 打进产物，零网络请求。
 */
import { parseSvgContent, type SvgContent } from './svg'

const modules = import.meta.glob<string>('../svg/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** 图标名 → 解析结果（含 null，避免重复解析未知名） */
const cache = new Map<string, SvgContent | null>()

function toIconName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1).replace(/\.svg$/, '')
}

/** 按名称取内置图标；`local/` 前缀可有可无 */
export function getLocalIcon(name: string): SvgContent | null {
  const key = name.replace(/^local[/:]/, '').trim()
  if (!key) return null
  if (cache.has(key)) return cache.get(key) ?? null
  const hit = Object.entries(modules).find(([path]) => toIconName(path) === key)
  const parsed = hit ? parseSvgContent(hit[1]) : null
  cache.set(key, parsed)
  return parsed
}

/** 全部内置图标名（文档与调试用） */
export function localIconNames(): string[] {
  return Object.keys(modules).map(toIconName).sort()
}
