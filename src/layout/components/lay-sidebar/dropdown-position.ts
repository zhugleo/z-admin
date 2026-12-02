/**
 * 顶部菜单下拉层的定位计算（纯函数）。
 *
 * 横向菜单处在 overflow 滚动容器里，下拉层必须改成视口坐标才能不被裁切，
 * 于是"放哪"这件事得自己算：一级挂在触发项下方，嵌套层挂在触发项右侧，
 * 右侧放不下时翻到左边。抽成纯函数便于覆盖边界情况，组件只负责读写 DOM。
 */

/** 触发项的视口矩形（只用到这四个边） */
export interface TriggerRect {
  left: number
  right: number
  top: number
  bottom: number
}

export interface DropdownPositionOptions {
  /** 是否为顶栏一级子菜单；false 表示下拉层里的嵌套子菜单 */
  isRoot: boolean
  /** 下拉层自身宽度（用于判断右侧是否放得下） */
  width: number
  /** 视口宽度 */
  viewportWidth: number
  /** 距离视口的留白 */
  gap?: number
}

/** 下拉层左上角的视口坐标 */
export interface DropdownPosition {
  left: number
  top: number
}

export function resolveDropdownPosition(
  rect: TriggerRect,
  { isRoot, width, viewportWidth, gap = 8 }: DropdownPositionOptions,
): DropdownPosition {
  // 一级挂在下方，嵌套层向上错 4px 与触发项标题对齐
  let left = isRoot ? rect.left : rect.right
  const top = isRoot ? rect.bottom : rect.top - 4

  // 右侧放不下就翻到触发项左边（三级菜单最容易撞到视口右缘）
  if (left + width > viewportWidth - gap) left = rect.left - width

  return {
    left: Math.round(Math.max(gap, left)),
    top: Math.round(Math.max(gap, top)),
  }
}
