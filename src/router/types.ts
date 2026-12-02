/**
 * router 模块内部类型（business 层）
 *
 * 只描述路由引擎内部的数据形状，不改动 P1 冻结契约（src/types/permission.d.ts）。
 * 跨模块共享的权限/路由契约仍以 src/types/permission.d.ts 为准。
 */
import type { RouteRecordRaw } from 'vue-router'

/** keep-alive 缓存操作模式 */
export type CacheOperateMode = 'add' | 'delete' | 'refresh'

/** keep-alive 缓存操作载荷（与 permission store 的 cacheOperate 签名对齐） */
export interface CacheOperatePayload {
  mode: CacheOperateMode
  name: string
}

/**
 * 静态路由模块的导出形状。
 * 静态路由用 RouteRecordRaw（含 vue-router 原生字段），meta 用宽松的 Record 以兼容
 * vue-router 的 RouteMeta 索引签名；权限字段与 P1 契约 PermissionRouteMeta 保持一致。
 */
export type StaticRouteRecord = RouteRecordRaw

/** import.meta.glob eager 扫描静态路由模块的产物：路径 → 模块（含 default 导出） */
export type StaticRouteModules = Record<
  string,
  { default: StaticRouteRecord | StaticRouteRecord[] }
>
