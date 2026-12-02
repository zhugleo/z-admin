/**
 * 动态路由契约再导出
 *
 * 按 ADR 0004 R1（base 层不得依赖 business 层），`RouteVO` 的权威定义
 * 放在 base 层 `src/types/api.d.ts`；`RouteMetaVO` 直接别名到权限层
 * `PermissionRouteMeta`（`src/types/permission.d.ts`），本文件不再维护字段表，
 * 杜绝两处契约漂移。
 *
 * 契约字段与权限成员冻结的 `AsyncRouteDTO` / `PermissionRouteMeta` 逐字段同构，
 * 详见 `docs/permission/contract.md §2/§3`。
 *
 * 权限层消费示例：
 * ```ts
 * import type { RouteVO, RouteMetaVO } from "@/api/types/route";
 * getAsyncRoutes(): Promise<ApiResponse<RouteVO[]>>;
 * ```
 */
export type { RouteVO } from '@/types/api'
export type { PermissionRouteMeta as RouteMetaVO } from '@/types/permission'
