/**
 * render 函数返回值归一化（adapter 层工具）。
 *
 * 契约层 TableColumn.render / DetailItem.render 允许返回 unknown，
 * 本模块将其收敛为 Vue 可渲染的 VNodeChild：
 * - string / number → 直接作为文本节点
 * - VNode / VNode 数组 → 原样透传
 * - null / undefined / false → 渲染为空
 */
import { h } from 'vue'
import type { VNodeChild } from 'vue'

/**
 * 归一化 render 返回值。
 * 主要服务 ProTable 列 render（对接 view-ui-plus 的 (h, params) => VNodeChild 约定）
 * 与 DetailPage 描述项 render。
 */
export function normalizeRenderResult(result: unknown): VNodeChild {
  if (result === null || result === undefined || result === false) return ''
  if (typeof result === 'string' || typeof result === 'number') return String(result)
  if (Array.isArray(result)) return result.map(item => normalizeRenderResult(item))
  return result as VNodeChild
}

/**
 * 以 div 包裹归一化结果，保证 iView Table render 约定（必须返回单个 VNode）成立。
 */
export function wrapRenderResult(result: unknown): ReturnType<typeof h> {
  return h('div', { class: 're-render-result' }, [normalizeRenderResult(result)])
}
