/**
 * 全站 API 数据契约（核心类型地基 / 唯一契约来源）
 *
 * 本文件位于 base 层（`src/types/**`），是所有接口、请求层、Mock、store 与组件
 * 共同遵守的唯一契约来源。按 ADR 0004 R1（base 不得依赖 business），
 * 所有跨层共享的数据契约在此定义；`src/api/types/{route,dict}.d.ts` 仅做再导出。
 *
 * 覆盖内容：
 * - 响应包 `ApiResponse<T>`、业务错误码 `ResultCode`
 * - 分页表格契约 `PageResult<T>`（与组件 B 共建，请求统一 resolve `{ list, total }`）
 * - 登录态结构 `DataInfo<T>`（auth 模块与 user store 共用）
 * - 请求层基础类型 `RequestMethods`、`HttpClientRequestConfig`、
 *   `HttpClientResponse`、`HttpClientError`（`src/utils/http/types.d.ts` 在此基础上细化）
 * - 动态路由契约 `RouteVO`（字段与权限成员 `AsyncRouteDTO` 同构）；`RouteMetaVO`
 *   直接别名到权限层 `PermissionRouteMeta`，杜绝两处字段表漂移
 *   （见 `docs/permission/contract.md §2/§3`）
 * - 字典契约 `DictVO` / `DictQuery`（后端语义；展示层 `DictItem` 由组件 B 定义）
 * - 业务示例契约 `PageQuery` / `UserVO` / `UserQuery` / `UserPayload` /
 *   `UploadResult`（ProTable 列表分页排序、ProForm 提交、Upload 上传的联调数据）
 *
 * 约定：只描述"数据长什么样"，不含运行时逻辑；契约层零 `any`、零隐式 `any`。
 */
import type { Method, AxiosError, AxiosResponse, AxiosRequestConfig } from 'axios'
import type { PermissionRouteMeta } from './permission'

/* -------------------------------------------------------------------------- */
/* 一、通用响应与错误码                                                        */
/* -------------------------------------------------------------------------- */

/**
 * 业务状态码枚举（对应后端响应包中的 `code` 字段）
 *
 * 请求层据此判断成功/失败：仅 `SUCCESS` 视为业务成功，其余均进入错误处理。
 * 后端自定义业务错误码请使用 1000 及以上的数值区间，避免与 HTTP 状态码冲突。
 *
 * 注意：本文件是 `.d.ts`，此枚举仅提供编译期契约；运行时若需引用
 * `ResultCode.SUCCESS` 这类值，应由请求层（T3）提供对应的运行时常量模块。
 */
export enum ResultCode {
  /** 请求成功 */
  SUCCESS = 200,
  /** 请求参数校验失败 */
  BAD_REQUEST = 400,
  /** 未登录或 Token 已失效（触发无感刷新） */
  UNAUTHORIZED = 401,
  /** 已登录但无访问权限 */
  FORBIDDEN = 403,
  /** 请求的资源不存在 */
  NOT_FOUND = 404,
  /** 请求超时 */
  REQUEST_TIMEOUT = 408,
  /** 服务端内部错误 */
  INTERNAL_SERVER_ERROR = 500,
  /** 业务自定义错误码起始值（后端自由扩展区间下界） */
  BIZ_ERROR = 1000,
}

/**
 * 后端统一响应包
 *
 * @template T 业务数据类型，由各接口自行声明；成功时 `code === ResultCode.SUCCESS`
 *
 * @example
 * ```ts
 * http.request<ApiResponse<UserVO>>("get", "/user/info");
 * ```
 */
export interface ApiResponse<T> {
  /** 业务状态码，语义见 `ResultCode` */
  code: number
  /** 后端返回的提示信息，失败时用于错误提示 */
  message: string
  /** 业务数据。失败场景下后端可能返回 null，由消费方按实际接口约束 */
  data: T
}

/**
 * 分页查询返回契约（表格数据统一入口，与组件 B 共建）
 *
 * 所有业务表格的 request 必须 resolve 为 `{ list, total }`：
 * iView Table 的 data 取自 `list`，Page 的 total 取自 `total`。
 *
 * @template T 单条记录类型
 */
export interface PageResult<T = Record<string, unknown>> {
  /** 当前页数据列表 */
  list: T[]
  /** 满足查询条件的总记录数（用于分页器） */
  total: number
}

/**
 * 登录态与令牌信息结构
 *
 * 存储于 Cookie / localStorage 中，`auth` 模块与 user store 共同消费。
 * `DataInfo<T>` 的泛型参数描述 `expires` 的类型：
 * - `DataInfo<number>`：过期时间为时间戳（毫秒）
 * - `DataInfo<Date>`：过期时间为日期对象（写入前需序列化）
 *
 * @template T 过期时间字段 `expires` 的类型
 */
export interface DataInfo<T> {
  /** 访问令牌 */
  accessToken: string
  /** accessToken 的过期时间 */
  expires: T
  /** 用于调用刷新令牌接口的新令牌 */
  refreshToken: string
  /** 当前登录用户头像 */
  avatar?: string
  /** 当前登录用户名 */
  username?: string
  /** 当前登录用户昵称 */
  nickname?: string
  /** 当前登录用户的角色标识集合 */
  roles?: string[]
  /** 当前登录用户的按钮级权限码集合 */
  permissions?: string[]
}

/* -------------------------------------------------------------------------- */
/* 二、请求层基础类型                                                          */
/* -------------------------------------------------------------------------- */

/** HTTP 请求方法联合类型（axios Method 中框架实际支持的子集） */
export type RequestMethods = Extract<
  Method,
  'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head'
>

/**
 * 请求错误类型
 *
 * 在 axios 原生错误基础上扩展取消标记，供请求层区分"主动取消"与"真实失败"。
 */
export interface HttpClientError extends AxiosError {
  /** 是否为主动取消的请求（取消时不弹错误提示） */
  isCancelRequest?: boolean
}

/**
 * 请求配置类型
 *
 * 在 `AxiosRequestConfig` 基础上挂载请求/响应前置回调钩子，
 * 供拦截器与业务方注入自定义逻辑（如签名、脱敏）。
 */
export interface HttpClientRequestConfig extends AxiosRequestConfig {
  /** 请求发出前的回调，可用于修改配置 */
  beforeRequestCallback?: (request: HttpClientRequestConfig) => void
  /** 响应到达后的回调，可用于预处理数据 */
  beforeResponseCallback?: (response: HttpClientResponse) => void
}

/**
 * 响应类型
 *
 * 通过 `Omit` 重写 `config` 字段以携带框架自定义配置，
 * 避免与 axios 内部 `InternalAxiosRequestConfig` 的类型冲突。
 */
export interface HttpClientResponse<T = unknown> extends Omit<AxiosResponse<T>, 'config'> {
  /** 本次请求最终使用的配置（含回调钩子） */
  config: HttpClientRequestConfig
}

/* -------------------------------------------------------------------------- */
/* 三、动态路由契约（与权限成员 AsyncRouteDTO / PermissionRouteMeta 同构）      */
/* -------------------------------------------------------------------------- */

/**
 * 路由元信息（后端下发的 `meta` 字段结构）
 *
 * 直接复用权限成员冻结的 `PermissionRouteMeta`（位于同层 `src/types/permission.d.ts`），
 * 不在本文件重复维护字段表，杜绝两处契约漂移。
 * 权限层新增 meta 字段（如 `activePath` / `transition`）时，本类型自动同步。
 */
export type RouteMetaVO = PermissionRouteMeta

/**
 * 动态路由 DTO（后端返回的单条路由）
 *
 * 与权限成员的 `AsyncRouteDTO` 逐字段同构，`children` 以树形结构描述层级。
 * `component` 后端传字符串路径标识，由权限层映射为本地组件加载器。
 *
 * 接口签名：`getAsyncRoutes(): Promise<ApiResponse<RouteVO[]>>`
 */
export interface RouteVO {
  /** 路由/菜单唯一标识 */
  id: string | number
  /** 路由路径，支持动态段（如 /user/:id） */
  path: string
  /** 路由名称，全局唯一，用于 addRoute / keep-alive include / 重定向 */
  name: string
  /** 本地组件路径标识（如 "system/user/index"）；缺省时按 path 匹配组件 */
  component?: string
  /** 父级路由 id；为空或缺失时视为顶级路由 */
  parentId?: string | number | null
  /** 重定向目标；存在子级且缺省时取第一个子级 path 兜底 */
  redirect?: string
  /** 路由元信息 */
  meta: RouteMetaVO
  /** 子路由，递归同构 */
  children?: RouteVO[]
}

/* -------------------------------------------------------------------------- */
/* 四、数据字典契约（后端语义；展示层 DictItem 由组件 B 定义）                  */
/* -------------------------------------------------------------------------- */

/**
 * 字典项（后端下发结构，纯后端语义）
 *
 * 只描述后端字段：dictCode / dictType / dictLabel / dictValue / sort / disabled / children。
 * 不含任何展示层字段（value / label / color）：展示层 `DictItem` 由组件 B 在
 * `src/types/components.ts` 独立定义，需支持 localOptions 本地静态选项（无 dictCode）。
 *
 * 两层由组件 B 的 useDictAdapter（P3）映射，见下方 `ToDictItem`；
 * dictCode / dictType 仅作缓存 key 与归类，不进入展示层。
 * 本层不导出 `DictItem` 别名，避免两层语义被错误抹平。
 */
export interface DictVO extends Record<string, unknown> {
  /** 字典项唯一编码（缓存 key，后端必需） */
  dictCode: string
  /** 字典类型编码（用于归类与缓存） */
  dictType?: string
  /** 后端字典文案（映射为展示层 label） */
  dictLabel?: string
  /** 后端字典值（映射为展示层 value） */
  dictValue?: string | number
  /** 同级排序值，越小越靠前 */
  sort?: number
  /** 是否禁用该项 */
  disabled?: boolean
  /** 子级字典项（树形字典场景） */
  children?: DictVO[]
}

/**
 * 后端 VO → 展示层字典项的映射契约（仅类型签名，不提供运行时实现）
 *
 * 映射规则：
 * - `dictValue` → `value`
 * - `dictLabel` → `label`
 * - `disabled` → `disabled`
 * - `dictCode` / `dictType` 只作缓存 key 与归类，不进入展示层
 *
 * 实现方：组件 B 在 P3 的 `useDictAdapter` 中提供；数据层只固定类型形状。
 */
export interface DictItemView {
  /** 字典值，取自 `DictVO.dictValue` */
  value: string | number
  /** 显示文案，取自 `DictVO.dictLabel` */
  label: string
  /** 是否禁用，取自 `DictVO.disabled` */
  disabled?: boolean
}

/** 后端字典项 → 展示层字典项的转换函数契约 */
export type ToDictItem = (vo: DictVO) => DictItemView

/**
 * 分页查询基础入参（ProTable 列表类接口通用）
 *
 * 与组件 B 的 `TableRequestParams`（src/types/components.ts）职责分工：
 * 组件层 `page/pageSize` 由业务 adapter 映射为本层 `pageNum/pageSize` 后调 API，
 * 两层字段不混用；`sortOrder` 语义一致（asc/desc/false）。
 */
export interface PageQuery {
  /** 页码（从 1 开始） */
  pageNum?: number
  /** 每页条数 */
  pageSize?: number
  /** 排序字段（服务端排序时透传） */
  sortField?: string
  /** 排序方向；`false` 表示取消排序（不参与查询） */
  sortOrder?: 'asc' | 'desc' | false
}

/**
 * 上传结果（Upload 组件 modelValue 与回显数据）
 */
export interface UploadResult {
  /** 文件唯一标识（删除/预览时回传后端） */
  fileId: string
  /** 原始文件名 */
  fileName: string
  /** 可访问的文件地址 */
  url: string
  /** 文件大小（字节） */
  size: number
}

/**
 * 用户实体（系统用户管理示例业务：ProTable 行数据 / ProForm 回显）
 *
 * `status` 使用字典 `sys_normal_disable`（0 正常 / 1 停用），
 * 前端经 DictSelect 渲染，契约层只存原始字典值。
 */
export interface UserVO {
  /** 用户 id（主键） */
  id: number
  /** 登录用户名 */
  username: string
  /** 用户昵称 */
  nickname: string
  /** 手机号 */
  mobile?: string
  /** 邮箱 */
  email?: string
  /** 状态（字典 sys_normal_disable 的 dictValue） */
  status: number
  /** 创建时间（后端格式化字符串） */
  createdAt: string
}

/**
 * 用户查询入参（ProTable 查询表单 + 分页排序）
 */
export interface UserQuery extends PageQuery {
  /** 关键字：模糊匹配用户名或昵称 */
  keyword?: string
  /** 状态精确过滤（字典 sys_normal_disable） */
  status?: number
}

/**
 * 用户新增/编辑提交入参（ProForm payload；id 由服务端生成，编辑时另行透传）
 */
export interface UserPayload {
  /** 登录用户名 */
  username: string
  /** 用户昵称 */
  nickname: string
  /** 手机号 */
  mobile?: string
  /** 邮箱 */
  email?: string
  /** 状态（字典 sys_normal_disable 的 dictValue） */
  status: number
}

/**
 * 字典查询参数（用于远程搜索与分页拉取）
 */
export interface DictQuery {
  /** 字典类型编码（精确匹配） */
  dictType?: string
  /** 关键字模糊搜索（匹配编码或文案） */
  keyword?: string
  /** 页码（从 1 开始） */
  pageNum?: number
  /** 每页条数 */
  pageSize?: number
}
