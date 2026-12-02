/**
 * 字符串图标来源解析 —— 纯函数，不碰 DOM，便于单测。
 *
 * 协议（详见 docs/design/icon.md）：
 *   ivu/ios-home | ivu:ios-home | ios-home   → view-ui-plus 字体图标（首选）
 *   local/setting | setting                  → 内置 SVG 集
 *   iconify/ph:house | iconify/lucide/home   → Iconify（本地注册表优先）
 *   iconfont/xxx                             → 自托管 font-class
 *   sprite/xxx                               → 自托管 symbol sprite
 *   组件对象                                  → 构建期编译的 SVG 组件（unplugin-icons）
 */
import type { Component } from 'vue'
import { getLocalIcon } from './local'
import { getIconifyIcon } from './iconify'

export type IconKind = 'component' | 'ivu' | 'local' | 'iconify' | 'iconfont' | 'sprite' | 'none'

export interface ParsedIcon {
  kind: IconKind
  /** ivu 的 type / local 名 / iconify 图标名 / iconfont 名 / sprite id */
  name: string
  /** iconify 集合前缀，其余来源为空串 */
  prefix: string
  component: Component | null
  /** 原始写法，用于告警文案 */
  raw: string
}

const EMPTY: ParsedIcon = { kind: 'none', name: '', prefix: '', component: null, raw: '' }

const SCHEME_RE = /^(ivu|local|iconify|iconfont|sprite)[/:](.+)$/
const IVU_NAME_RE = /^(ios|md|logo)-/
const DEFAULT_ICONIFY_PREFIX = 'ph'

/** 解析图标写法；无法识别时返回 kind = none */
export function parseIcon(icon?: string | Component): ParsedIcon {
  if (!icon) return EMPTY
  if (typeof icon !== 'string') return { ...EMPTY, kind: 'component', component: icon }

  const raw = icon.trim()
  if (!raw) return EMPTY

  const scheme = SCHEME_RE.exec(raw)
  if (scheme) {
    const [, kind, value] = scheme
    if (kind === 'iconify') {
      const { prefix, name } = splitIconifyName(value)
      return { kind: 'iconify', name, prefix, component: null, raw }
    }
    const name = kind === 'iconfont' ? value.replace(/^icon-/, '') : value
    return { kind: kind as IconKind, name, prefix: '', component: null, raw }
  }

  // 裸名：内置集优先，其次按 ionicons 命名约定归到 view-ui-plus
  if (getLocalIcon(raw)) return { kind: 'local', name: raw, prefix: '', component: null, raw }
  if (IVU_NAME_RE.test(raw)) return { kind: 'ivu', name: raw, prefix: '', component: null, raw }

  return { ...EMPTY, raw }
}

/** 该写法能否渲染出图标（用于菜单首字占位等业务回退判断） */
export function hasIcon(icon?: string | Component): boolean {
  const parsed = parseIcon(icon)
  switch (parsed.kind) {
    case 'component':
    case 'ivu':
    case 'iconfont':
    case 'sprite':
      return true
    case 'local':
      return getLocalIcon(parsed.name) !== null
    case 'iconify':
      return getIconifyIcon(parsed.prefix, parsed.name) !== null
    default:
      return false
  }
}

/** `ph:house` / `ph/house` / `house`（补默认集合前缀） */
function splitIconifyName(value: string): { prefix: string; name: string } {
  const colon = value.indexOf(':')
  if (colon > 0) return { prefix: value.slice(0, colon), name: value.slice(colon + 1) }
  const slash = value.indexOf('/')
  if (slash > 0) return { prefix: value.slice(0, slash), name: value.slice(slash + 1) }
  return { prefix: DEFAULT_ICONIFY_PREFIX, name: value }
}
