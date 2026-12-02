/**
 * 主题数据态定义（8 套主题 + 亮暗）。
 *
 * 唯一权威色值在 src/style/tokens.css 的 html[data-theme="*"] 块；
 * 本表是运行时镜像——切主题时由 useDataThemeChange 以行内变量写到 <html>，
 * 会覆盖 tokens.css。改色值时两处必须同步，否则首屏（JS 前）与切换后不一致。
 *
 * 与 docs/theme/tokens.md §4.4 对齐：每套主题定义主色 themeColor 与
 * 导航语义变量（侧栏底/悬浮/文字/激活/Logo 底），在运行时写入 --admin-*。
 * 这些是「数据」，令牌 CSS 变量出口见 src/style/tailwind.css（P3 落盘）。
 */
import type { LayoutMode } from '@/types/store'

/** 8 套主题标识 */
export type ThemeName =
  'light' | 'default' | 'saucePurple' | 'pink' | 'dusk' | 'volcano' | 'mingQing' | 'auroraGreen'

/** 单套主题的暗色变体（仅亮底主题需要：暗色界面里侧栏必须翻成暗底） */
export interface DarkSidebarDefinition {
  /** 侧栏背景（--admin-bg-sidebar） */
  sidebarBg: string
  /** 侧栏悬浮背景（--admin-sidebar-hover） */
  sidebarHover: string
  /** 侧栏文字（--admin-sidebar-text） */
  sidebarText: string
  /** 侧栏 Logo 区背景（--admin-sidebar-logo-bg） */
  sidebarLogoBg: string
  /** 侧栏 Logo 文字（--admin-sidebar-logo-text） */
  sidebarLogoText: string
}

/** 单套主题的数据定义 */
export interface ThemeDefinition {
  /** 主题标识 */
  name: ThemeName
  /** 中文名（设置面板展示） */
  label: string
  /** 主色（--admin-color-primary 亮色基准） */
  primary: string
  /** 侧栏背景（--admin-bg-sidebar） */
  sidebarBg: string
  /** 侧栏悬浮背景（--admin-sidebar-hover） */
  sidebarHover: string
  /** 侧栏文字（--admin-sidebar-text） */
  sidebarText: string
  /** 侧栏激活色（--admin-sidebar-active） */
  sidebarActive: string
  /** 侧栏 Logo 区背景（--admin-sidebar-logo-bg） */
  sidebarLogoBg: string
  /** 侧栏 Logo 文字（--admin-sidebar-logo-text） */
  sidebarLogoText: string
  /** 暗色变体：只给亮底主题（light）准备，不填则暗色下沿用本色 */
  darkSidebar?: DarkSidebarDefinition
}

/** 8 套主题表（与 tokens.md 保持一致） */
export const THEMES: ThemeDefinition[] = [
  {
    name: 'light',
    label: '亮白',
    primary: '#2d8cf0',
    sidebarBg: '#ffffff',
    sidebarHover: '#f6f6f6',
    sidebarText: 'rgba(0,0,0,0.6)',
    sidebarActive: '#2d8cf0',
    sidebarLogoBg: '#ffffff',
    sidebarLogoText: 'rgba(0,0,0,0.85)',
    // 白底侧栏在暗色界面里必须翻成暗底，否则整块侧栏亮着不动
    darkSidebar: {
      sidebarBg: '#1c1c1c',
      sidebarHover: 'rgba(255,255,255,0.08)',
      sidebarText: 'rgba(255,255,255,0.65)',
      sidebarLogoBg: '#141414',
      sidebarLogoText: '#ffffff',
    },
  },
  {
    name: 'default',
    label: '道奇蓝',
    primary: '#2d8cf0',
    sidebarBg: '#001428',
    sidebarHover: 'rgba(64,145,247,0.15)',
    sidebarText: 'rgba(254,254,254,0.65)',
    sidebarActive: '#4091f7',
    sidebarLogoBg: '#002040',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'saucePurple',
    label: '深紫罗兰',
    primary: '#722ed1',
    sidebarBg: '#130824',
    sidebarHover: 'rgba(105,58,201,0.15)',
    sidebarText: '#7a80b4',
    sidebarActive: '#693ac9',
    sidebarLogoBg: '#1f0c38',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'pink',
    label: '深粉',
    primary: '#eb2f96',
    sidebarBg: '#28081a',
    sidebarHover: 'rgba(216,68,147,0.15)',
    sidebarText: '#7a80b4',
    sidebarActive: '#d84493',
    sidebarLogoBg: '#3f0d29',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'dusk',
    label: '猩红',
    primary: '#f5222d',
    sidebarBg: '#2a0608',
    sidebarHover: 'rgba(225,60,57,0.15)',
    sidebarText: 'rgba(254,254,254,0.65)',
    sidebarActive: '#e13c39',
    sidebarLogoBg: '#42090c',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'volcano',
    label: '橙红',
    primary: '#fa541c',
    sidebarBg: '#2b0e05',
    sidebarHover: 'rgba(232,95,51,0.15)',
    sidebarText: 'rgba(254,254,254,0.65)',
    sidebarActive: '#e85f33',
    sidebarLogoBg: '#441708',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'mingQing',
    label: '绿宝石',
    primary: '#13c2c2',
    sidebarBg: '#032121',
    sidebarHover: 'rgba(89,191,193,0.15)',
    sidebarText: '#7a80b4',
    sidebarActive: '#59bfc1',
    sidebarLogoBg: '#053434',
    sidebarLogoText: '#ffffff',
  },
  {
    name: 'auroraGreen',
    label: '酸橙绿',
    primary: '#52c41a',
    sidebarBg: '#0b1e15',
    sidebarHover: 'rgba(96,172,128,0.15)',
    sidebarText: '#7a80b4',
    sidebarActive: '#60ac80',
    sidebarLogoBg: '#112f21',
    sidebarLogoText: '#ffffff',
  },
]

/** localStorage 中布局/主题配置的键（单一命名空间） */
export const LAYOUT_STORAGE_KEY = 'z-admin:layout'

/** 持久化的布局配置数据态 */
export interface LayoutStorage {
  /** 当前主题 */
  theme: ThemeName
  /** 是否暗色 */
  darkMode: boolean
  /** 布局模式 */
  layout: LayoutMode
  /** 主色（用户自定义时可覆盖主题默认值） */
  themeColor: string
}

/** 默认布局配置 */
export const DEFAULT_LAYOUT_STORAGE: LayoutStorage = {
  // 默认道奇蓝：三种布局的菜单区都按深色区域呈现；「亮白」仍可在设置里手动选择
  theme: 'default',
  darkMode: false,
  layout: 'vertical',
  themeColor: '#2d8cf0',
}

/** 按名称查主题定义，缺省回退到 light */
export function findTheme(name: ThemeName | string | undefined | null): ThemeDefinition {
  return THEMES.find(t => t.name === name) ?? THEMES[0]
}
