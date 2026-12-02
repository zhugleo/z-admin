/**
 * Pinia store State 类型契约（六个 store）
 *
 * 全站 store 统一采用 setup store 写法，本文件定义各 store 的 State 形状。
 * 各 store 模块以此为唯一类型来源，保证跨模块消费时类型稳定、零隐式 any。
 *
 * 消费方：
 * - user / permission store → 权限路由成员（`useUserStore().roles/permissions`）
 * - theme store → 组件 A（唯一持有 `mode/layout/darkMode/themeColor` 数据态；
 *   layout 不放在 app store，避免双处漂移；主题令牌由组件 A 定义）
 * - settings store → 布局的固定头 / 标签显隐（`fixedHeader` / `hideTabs`）
 * - multiTags store → 标签页布局（State + actions 契约）
 * - dict store → 字典版本号缓存（State + actions 契约，P3 T5）
 *
 * 注意：权限判定相关的全局类型由权限成员在 `src/types/permission.d.ts` 维护，
 * 本文件只描述 store 自身的数据状态，不涉及权限函数签名。
 */
import type { DictVO, RouteMetaVO, RouteVO } from './api'

/**
 * 单个多标签页（路由标签）记录
 *
 * 标签页是路由信息的快照，用于标签栏渲染与 keep-alive 缓存匹配。
 */
export interface MultiTag {
  /** 路由完整路径，标签唯一标识 */
  path: string
  /** 路由名称（与组件 name 对应） */
  name: string
  /** 路由元信息（标题、图标、是否固定等） */
  meta: RouteMetaVO
  /** 路由 query 参数快照 */
  query?: Record<string, unknown>
  /** 路由 params 参数快照 */
  params?: Record<string, unknown>
}

/** user store：登录用户身份、角色与权限数据 */
export interface UserState {
  /** 访问令牌（无感刷新的入口数据） */
  token: string
  /** 用户头像地址 */
  avatar: string
  /** 登录用户名 */
  username: string
  /** 用户昵称（展示用） */
  nickname: string
  /** 角色标识集合，供给权限路由做菜单过滤 */
  roles: string[]
  /** 按钮级权限码集合，供给 `hasAuth/hasPerms(codes)` 判定 */
  permissions: string[]
  /** 是否勾选"记住我" */
  isRemembered: boolean
  /** 本次登录持续天数（记住我场景） */
  loginDay: number
  /** 联系邮箱（个人中心可修改） */
  email: string
  /** 联系电话（个人中心可修改） */
  phone: string
  /** 个人简介 */
  bio: string
  /** 密保问题与答案 */
  securityQuestion: string
  securityAnswer: string
  /** 站内通知偏好 */
  notifications: { account: boolean; system: boolean; todo: boolean }
}

/** 设备类型（用于响应式布局分支） */
export type DeviceType = 'desktop' | 'mobile'

/**
 * 布局模式（权威来源为 theme store 的 layout）：
 * - vertical：左侧菜单模式（左侧深色菜单 + 右侧内容）
 * - mix：左侧菜单混合模式（左侧深色一级 + 浅色二级双菜单）
 * - horizontal：顶部菜单模式（顶部深色菜单 + 下方内容）
 */
export type LayoutMode = 'vertical' | 'horizontal' | 'mix'

/**
 * app store：运行时 UI 状态
 *
 * 注意：`layout` / `darkMode` / `themeColor` 不在此 store，
 * 统一由 theme store 持有（唯一数据源，避免双处漂移）。
 */
export interface AppState {
  /** 侧边栏状态 */
  sidebar: {
    /** 侧边栏是否展开（注意字段名是 `sidebar.opened`，不是 sidebarStatus） */
    opened: boolean
    /** 展开/收起是否禁用动画 */
    withoutAnimation: boolean
    /** 是否由用户手动点击折叠（区分响应式自动折叠） */
    isClickCollapse: boolean
  }
  /** 当前设备类型 */
  device: DeviceType
  /** 视口尺寸（用于响应式布局计算） */
  viewportSize: {
    width: number
    height: number
  }
}

/** settings store：可由用户调整的系统设置项（fixedHeader / hideTabs 在此 store） */
export interface SettingsState {
  /** 系统标题（浏览器标签与布局头部展示） */
  title: string
  /** 是否固定头部 */
  fixedHeader: boolean
  /** 是否隐藏侧边栏 */
  hiddenSideBar: boolean
  /** 是否显示多标签页（对应布局侧 hideTabs） */
  hideTabs: boolean
  /** 是否显示 Logo */
  showLogo: boolean
  /** 是否全局开启页面缓存 */
  keepAlive: boolean
  /** 菜单收缩成窄栏时是否连同文字一起展示（默认仅图标） */
  collapseShowText: boolean
  /** 左侧混合模式的二级栏是否固定（false 时悬浮，点一级菜单才展开） */
  mixSecondaryPinned: boolean
  /** 左侧混合模式的二级栏宽度（px，可拖拽右边缘调整） */
  mixSecondaryWidth: number
  /** 界面字号缩放比例（1 为默认 14px 基准，设置抽屉可直接选档） */
  fontSizeScale: number
}

/** multiTags store：多标签页缓存状态 */
export interface MultiTagsState {
  /** 已打开的标签页列表 */
  multiTags: MultiTag[]
  /** 是否持久化标签页到本地存储 */
  multiTagsCache: boolean
}

/**
 * multiTags store 对外 actions 契约（供 lay-tag / useTag 消费）
 *
 * 这里只固定接口签名；实现由数据层 T4（P2）的 setup store 提供。
 * 参数统一用路由 `path` 作为标签唯一标识。
 */
export interface MultiTagsActions {
  /** 新增标签（已存在则激活） */
  addTag(tag: MultiTag): void
  /** 按 path 关闭标签 */
  closeTag(path: string): void
  /** 关闭除指定标签外的其他标签 */
  closeOtherTags(path: string): void
  /** 关闭全部标签（固定标签按 fixedTag 保留） */
  closeAllTags(): void
  /** 刷新标签（触发对应路由页面重建） */
  refreshTag(path: string): void
  /** 固定/取消固定标签 */
  pinTag(path: string, pinned: boolean): void
  /** 局部更新标签信息 */
  updateTag(path: string, patch: Partial<MultiTag>): void
  /** 拖拽重排标签 */
  moveTag(fromIndex: number, toIndex: number): void
  /** 开启/关闭标签持久化 */
  setMultiTagsCache(enabled: boolean): void
  /** 与权限路由产出对齐：移除已无路由对应的标签、补入固定标签 */
  syncWithRoutes(routes: RouteVO[]): void
}

/** permission store：动态路由与菜单派生数据 */
export interface PermissionState {
  /** 静态路由生成的菜单（无需后端下发） */
  constantMenus: RouteVO[]
  /** 完整菜单（静态 + 动态，经权限过滤与排序） */
  wholeMenus: RouteVO[]
  /** 路由的一维扁平化形式（供标签页/缓存遍历） */
  flatteningRoutes: RouteVO[]
  /** 当前被 keep-alive 缓存的路由名称集合 */
  cachePageList: string[]
}

/**
 * theme store：主题数据态
 *
 * 仅保存模式与布局数据，不保存具体色值令牌；
 * 令牌表由组件 A 定义，store 通过 `mode/layout` 供其消费。
 */
export interface ThemeState {
  /** 明暗模式 */
  mode: 'light' | 'dark'
  /** 是否暗色（与 mode 同步，供组件 A 写 html.dark 类） */
  darkMode: boolean
  /** 布局模式（vertical / horizontal / mix，布局统一从本 store 读取） */
  layout: LayoutMode
  /** 主题主色（仅存数据态，令牌与梯度算法由组件 A 定义） */
  themeColor: string
}

/**
 * dict store：字典版本号缓存状态
 *
 * 字典项缓存权威实现为 `@/utils/dict`（版本号驱动的内存 Map），
 * 本契约只描述 store 自身暴露的数据态；字典项经 actions 异步返回。
 */
export interface DictState {
  /** 加载中的字典编码集合（供组件渲染 loading 态） */
  loadingCodes: string[]
}

/**
 * dict store 对外 actions 契约（供 DictSelect / ProForm / 字典渲染消费）
 *
 * 保证同一 dictCode 只发一次请求：缓存命中零请求、并发调用共享在途 Promise。
 */
export interface DictActions {
  /** 按字典编码取字典项：缓存命中直接返回，否则查版本号后拉取并写缓存 */
  getDictByCode(dictCode: string): Promise<DictVO[]>
  /** 失效缓存：不传 dictCode 清空全部；下次取数重新查版本并拉取 */
  invalidate(dictCode?: string): void
  /** 强制刷新：先失效再重新拉取（绕过缓存） */
  refresh(dictCode: string): Promise<DictVO[]>
}
