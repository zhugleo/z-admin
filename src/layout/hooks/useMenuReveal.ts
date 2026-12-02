/**
 * 标签页与菜单联动：请求定位 + 容器内滚动工具。
 *
 * - 触发端只发「要把哪个菜单路径露出来」，不碰菜单 DOM；
 * - 各布局菜单自己订阅，按当前形态决定滚哪个容器、是否展开父级；
 * - 只改容器的 scrollTop/scrollLeft，不用原生 scrollIntoView 带着整页滚。
 */
import { nextTick, ref, watch, type WatchStopHandle } from 'vue'

interface RevealRequest {
  path: string
  /** 同一路径重复点击也要触发，靠序号让 watch 每次都执行 */
  seq: number
}

const request = ref<RevealRequest | null>(null)
let sequence = 0

/** 请求把菜单路径滚进可视区（点当前标签也要能触发） */
export function requestMenuReveal(path: string): void {
  if (!path) return
  sequence += 1
  request.value = { path, seq: sequence }
}

/** 订阅定位请求；回调在下一帧执行，等菜单展开/重挂载完成 */
export function onMenuReveal(handler: (path: string) => void): WatchStopHandle {
  return watch(request, req => {
    if (!req) return
    void nextTick(() => handler(req.path))
  })
}

/** 按 data-menu-path 在容器内找菜单节点（路径含 / 等字符，不用拼属性选择器） */
export function findMenuElement(container: HTMLElement | null, path: string): HTMLElement | null {
  if (!container || !path) return null
  return (
    Array.from(container.querySelectorAll<HTMLElement>('[data-menu-path]')).find(
      el => el.dataset.menuPath === path,
    ) ?? null
  )
}

/**
 * 把目标滚进容器可视区，返回是否发生了滚动。
 * padding 留一点余量，避免目标贴边或被上级阴影压住。
 */
export function scrollElementIntoView(
  container: HTMLElement | null,
  target: HTMLElement | null,
  axis: 'x' | 'y' = 'y',
  padding = 8,
): boolean {
  if (!container || !target) return false
  const box = container.getBoundingClientRect()
  const item = target.getBoundingClientRect()

  if (axis === 'y') {
    const top = item.top - box.top + container.scrollTop
    const bottom = top + item.height
    if (top < container.scrollTop + padding) {
      container.scrollTop = Math.max(0, top - padding)
      return true
    }
    if (bottom > container.scrollTop + container.clientHeight - padding) {
      container.scrollTop = bottom - container.clientHeight + padding
      return true
    }
    return false
  }

  const left = item.left - box.left + container.scrollLeft
  const right = left + item.width
  if (left < container.scrollLeft + padding) {
    container.scrollLeft = Math.max(0, left - padding)
    return true
  }
  if (right > container.scrollLeft + container.clientWidth - padding) {
    container.scrollLeft = right - container.clientWidth + padding
    return true
  }
  return false
}

/** 找到路径对应菜单项并滚动；找不到时返回 false（例如折叠在悬浮面板里） */
export function revealMenuPath(
  container: HTMLElement | null,
  path: string,
  axis: 'x' | 'y' = 'y',
  padding = 8,
): boolean {
  return scrollElementIntoView(container, findMenuElement(container, path), axis, padding)
}
