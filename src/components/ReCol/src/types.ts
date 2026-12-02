/**
 * ReCol 类型契约：view-ui-plus Col 栅格语义化子集。
 * 必须置于 view-ui-plus Row 内使用。
 */

/** 响应式配置对象（xs/sm/md/lg/xl/xxl 支持） */
export interface ReColResponsiveConfig {
  /** 栅格占据的列数 */
  span?: number
  /** 栅格顺序 */
  order?: number
  /** 栅格左侧间隔格数 */
  offset?: number
  /** 栅格向右移动格数 */
  push?: number
  /** 栅格向左移动格数 */
  pull?: number
}

/** 响应式断点取值：数字或配置对象 */
export type ReColResponsive = number | ReColResponsiveConfig

/** ReCol Props */
export interface ReColProps {
  /** 栅格占据的列数（共 24 格） */
  span?: number
  /** 栅格顺序 */
  order?: number
  /** 栅格左侧间隔格数 */
  offset?: number
  /** 栅格向右移动格数 */
  push?: number
  /** 栅格向左移动格数 */
  pull?: number
  /** <768px 响应式配置 */
  xs?: ReColResponsive
  /** ≥768px 响应式配置 */
  sm?: ReColResponsive
  /** ≥992px 响应式配置 */
  md?: ReColResponsive
  /** ≥1200px 响应式配置 */
  lg?: ReColResponsive
  /** ≥1920px 响应式配置 */
  xl?: ReColResponsive
  /** ≥2560px 响应式配置 */
  xxl?: ReColResponsive
}
