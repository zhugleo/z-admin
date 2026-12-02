import type { Component } from 'vue'
import type { RouteComponent } from 'vue-router'

/**
 * 超级管理员权限码。
 * 登录接口返回的 `permissions` 或用户的 `roles` 命中该值即视为超管，放行所有权限判定。
 * 字面量严格写作 "*:*:*"（三段各一个星号、段间无空格），勿写成 "*:* :*" 等变体。
 */
export type SuperPermissionCode = '*:*:*'

/** 权限码入参：单个 code 或 code 数组（hasAuth / hasPerms 统一签名） */
export type AuthCodes = string | string[]

/**
 * 路由 meta 契约。
 * 该结构是菜单渲染（组件 A）、标签页（状态数据）、权限过滤（权限模块）三方共享的元信息。
 * 所有字段均可选，兼容后端缺省与静态路由简写；允许扩展任意自定义字段。
 */
export interface PermissionRouteMeta extends Record<string, unknown> {
  /** 菜单/页面标题，用于 document.title、面包屑标题、标签页标题 */
  title?: string
  /** 图标标识（如 "ep/home-filled"）或图标组件 */
  icon?: string | Component
  /** 菜单排序权重，升序；缺省时由 ascending() 按位置自动补齐 */
  rank?: number
  /** 是否在左侧菜单显示；false 表示路由可达但不进菜单 */
  showLink?: boolean
  /** 是否强制显示父级目录（子项只有一个时仍显示父级） */
  showParent?: boolean
  /** 目录附加图标标识 */
  extraIcon?: string
  /** 是否缓存该页面（keep-alive，受 vue-router 限制仅对二级路由生效） */
  keepAlive?: boolean
  /** 是否为固定标签页（不可关闭） */
  fixedTag?: boolean
  /**
   * 是否为常驻标签页（首页）
   *
   * 比 `fixedTag` 更强：固定在标签栏第一位、不可关闭、不可取消固定、
   * 不参与标签数量上限计数，也不允许被拖拽换位。
   */
  affix?: boolean
  /** 外链地址；存在时组件替换为 IFrame 容器 */
  frameSrc?: string
  /**
   * 新窗口打开的外链地址（与 frameSrc 区别：frameSrc 内嵌，link 跳转到外部站点）。
   * 必须是含协议的完整 URL（如 https://...），MenuItem 据 `//` 判定为绝对地址。
   * 存在时菜单项渲染为 <a target="_blank">，不进入内部路由。
   */
  link?: string
  /** 是否不进入标签栏（刷新中转页等纯跳转路由） */
  hideTag?: boolean
  /** 页面级角色白名单；命中任一角色或超管放行，否则守卫拦截到 403 */
  roles?: string[]
  /** 按钮级权限码白名单；hasAuth() 的唯一数据来源 */
  auths?: string[]
  /** 标识该路由由后端动态下发（addAsyncRoutes 注入）；静态路由无此字段 */
  backstage?: boolean
  /** 是否保存滚动位置（配合守卫 scrollBehavior） */
  savedPosition?: boolean
  /** 菜单高亮覆盖路径；缺省用 route.path（组件 A 布局消费，纯展示字段，不参与权限判定） */
  activePath?: string
  /** 页面过渡动画名；缺省无过渡（组件 A 布局消费，纯展示字段，不参与权限判定） */
  transition?: string
}

/**
 * 后端返回的动态路由 DTO（getAsyncRoutes 的单条数据）。
 * 字段命名与状态数据成员的 RouteVO 保持一致，详见 docs/permission/contract.md。
 *
 * 注意：`component` 在后端是字符串路径标识，`addAsyncRoutes()` 会将其映射为
 * 本地 `import.meta.glob` 扫描到的组件加载器，产物类型见 ResolvedAsyncRoute。
 */
export interface AsyncRouteDTO {
  /** 路由/菜单唯一标识 */
  id: string | number
  /** 路由路径，支持动态段（如 /user/:id）与通配 */
  path: string
  /** 路由名称，全局唯一，用于 addRoute / keep-alive include / 重定向 */
  name: string
  /** 本地组件路径标识（如 "system/user/index"）；缺省时按 path 匹配组件 */
  component?: string
  /** 父级路由 id；为空或缺失时视为顶级路由 */
  parentId?: string | number | null
  /** 重定向目标；存在子级且本字段缺省时取第一个子级 path 兜底 */
  redirect?: string
  /** 路由元信息 */
  meta: PermissionRouteMeta
  /** 子路由，递归同构 */
  children?: AsyncRouteDTO[]
}

/** component 已由字符串映射为本地组件加载器后的动态路由（addAsyncRoutes 产物） */
export type ResolvedAsyncRoute = Omit<AsyncRouteDTO, 'component' | 'children'> & {
  /** 本地组件加载器；frameSrc 页面由布局层直接渲染 iframe，此字段不参与 */
  component?: RouteComponent
  /** 子路由，递归同构 */
  children?: ResolvedAsyncRoute[]
}

/** import.meta.glob 扫描 src/views 下 .vue/.tsx 的产物：组件路径 → 组件加载器 */
export type RouteComponentModules = Record<string, () => Promise<unknown>>

/**
 * 登录接口下发的用户鉴权信息（状态数据 useUserStore 消费）。
 * `roles` 用于页面级（meta.roles）与菜单过滤；`permissions` 用于按钮/接口级（hasPerms）。
 */
export interface UserAuth {
  /** 角色标识集合；含 "*:*:*" 表示超管 */
  roles: string[]
  /** 权限码集合；含 "*:*:*" 表示超管 */
  permissions: string[]
}

/**
 * 按钮/接口级权限判定签名（与组件 B 对齐）。
 * - hasAuth：读取当前路由 `meta.auths`（路由声明式权限）
 * - hasPerms：读取登录接口 `permissions`（账号数据式权限）
 * 两者均随 Pinia 用户态响应式更新，供 v-auth / v-perms 指令与 ReAuth / RePerms 组件消费。
 */
export type HasAuth = (codes: AuthCodes) => boolean
export type HasPerms = (codes: AuthCodes) => boolean

/**
 * 纯匹配引擎签名（base 层 `@/utils/auth`，零 store/router 依赖）。
 * 实现四态 + 通配 + 数组 AND 的匹配规则，供 usePermission 与单测复用。
 */
export type MatchPermissionCodes = (
  codes: AuthCodes,
  source: readonly string[] | undefined,
) => boolean

/** usePermission() 的返回契约（business 层 `@/router/usePermission`） */
export interface PermissionApi {
  hasAuth: HasAuth
  hasPerms: HasPerms
}
