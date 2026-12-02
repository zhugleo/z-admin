/**
 * SVG 内容解析与安全清洗 —— 本地资源、`svg` 入参、远程加载结果共用。
 *
 * 渲染走 v-html，因此凡是来自字符串的 SVG 一律先清洗：
 * 去掉脚本、事件属性、javascript: 协议与 foreignObject，只保留图形节点。
 */

export interface SvgContent {
  viewBox: string
  body: string
}

const DEFAULT_VIEW_BOX = '0 0 24 24'

/** 清洗 SVG 片段，仅保留纯图形标记 */
export function sanitizeSvgBody(body: string): string {
  return body
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript:/gi, '')
}

/** 从完整 SVG 文本中取出 viewBox 与内部图形，非法输入返回 null */
export function parseSvgContent(raw?: string): SvgContent | null {
  if (!raw) return null
  const match = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i.exec(raw)
  if (!match) return null
  const attrs = match[1] ?? ''
  const inner = sanitizeSvgBody(match[2] ?? '').trim()
  if (!inner) return null
  return {
    viewBox: /viewBox\s*=\s*"([^"]+)"/i.exec(attrs)?.[1] ?? deriveViewBox(attrs),
    body: inner,
  }
}

/** 无 viewBox 时用 width/height 推导，两者都缺则回退 24 视口 */
function deriveViewBox(attrs: string): string {
  const width = /width\s*=\s*"([\d.]+)"/i.exec(attrs)?.[1]
  const height = /height\s*=\s*"([\d.]+)"/i.exec(attrs)?.[1]
  return width && height ? `0 0 ${width} ${height}` : DEFAULT_VIEW_BOX
}
