/**
 * 布局内部类型。
 *
 * 只声明布局渲染所需的最小结构，权威契约来自：
 * - meta 字段：src/types/permission.d.ts 的 PermissionRouteMeta
 * - store 字段：src/types/store.d.ts
 * 本文件不重复维护字段表，避免漂移。
 */
import type { Ref } from 'vue'
import type { RouteVO } from '@/types/api'

/** 布局消费的路由菜单节点（与权限层产出 RouteVO 同构，布局只读） */
export type MenuNode = RouteVO

/** 标签页类型（复用状态数据层的 MultiTag） */
export type { MultiTag } from '@/types/store'

/** 折叠按钮/全屏等组件接收的布尔状态 */
export interface BooleanState {
  value: Ref<boolean>
  setTrue: () => void
  setFalse: () => void
  toggle: () => void
}
