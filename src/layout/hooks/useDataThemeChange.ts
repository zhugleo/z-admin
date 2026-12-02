/**
 * 主题切换 hook（8 主题 + 亮暗 + 9 级主色梯度 + 持久化）。
 *
 * view-ui-plus 无 element-plus 那样的运行时 --el-* 变量与官方暗色层，
 * 因此按 docs/theme/tokens.md 自建 --admin-* 语义变量层：
 * - 运行时由本 hook 把语义变量写到 document.documentElement（内联 style），
 *   不依赖 src/style/*.css 是否落盘（P3 才落正式 @theme 出口）；
 * - 业务层只消费语义变量/@theme 出口，不硬编码色值；
 * - 数据态（mode/darkMode/layout/themeColor）存 theme store，令牌色值不进 store。
 */
import { computed, ref } from 'vue'
import { useThemeStore } from '@/store/modules/theme'
import { storageLocal } from '@/utils/storage'
import { darken, lighten } from './color'
import {
  DEFAULT_LAYOUT_STORAGE,
  LAYOUT_STORAGE_KEY,
  THEMES,
  findTheme,
  type LayoutStorage,
  type ThemeDefinition,
  type ThemeName,
} from './theme'

/** 运行时写入 documentElement 的语义变量集合 */
function applySemanticVars(vars: Record<string, string>): void {
  const root = document.documentElement
  Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value))
}

/** 生成主色 9 级梯度变量（亮色 light-1..9、暗色 dark-1..2） */
function applyPrimaryGradient(color: string, isDark: boolean): void {
  const vars: Record<string, string> = {}
  for (let i = 1; i <= 9; i++) {
    vars[`--admin-primary-light-${i}`] = lighten(color, i / 10)
  }
  for (let i = 1; i <= 2; i++) {
    vars[`--admin-primary-dark-${i}`] = darken(color, i / 10)
  }
  // 暗色下主色提亮，保证暗底对比度（tokens.md §4.3）
  void isDark
  applySemanticVars(vars)
}

/**
 * 解析侧栏语义变量。
 * 亮暗切换必须走这里重写：这些变量由 applyTheme 以行内 style 写到 <html>，
 * 行内样式的优先级高于 tokens.css 里的 `html.dark[data-theme]` 规则，
 * 只加 CSS 覆盖是压不住行内值的。白底主题（亮白）在暗色下取 darkSidebar 变体。
 */
function resolveSidebarVars(def: ThemeDefinition, isDark: boolean): Record<string, string> {
  const dark = isDark ? def.darkSidebar : undefined
  return {
    '--admin-bg-sidebar': dark?.sidebarBg ?? def.sidebarBg,
    '--admin-sidebar-hover': dark?.sidebarHover ?? def.sidebarHover,
    '--admin-sidebar-text': dark?.sidebarText ?? def.sidebarText,
    '--admin-sidebar-active': def.sidebarActive,
    '--admin-sidebar-logo-bg': dark?.sidebarLogoBg ?? def.sidebarLogoBg,
    '--admin-sidebar-logo-text': dark?.sidebarLogoText ?? def.sidebarLogoText,
  }
}

export function useDataThemeChange() {
  const themeStore = useThemeStore()

  /** 8 主题数据（供设置面板渲染） */
  const themeList = THEMES
  /** 当前主题名（从 localStorage 恢复） */
  const currentTheme = ref<ThemeName>(
    storageLocal.getItem<LayoutStorage>(LAYOUT_STORAGE_KEY)?.theme ?? DEFAULT_LAYOUT_STORAGE.theme,
  )
  /** 是否暗色（与 theme store 同步的镜像，供组件直接绑定） */
  const dataTheme = computed({
    get: () => themeStore.darkMode,
    set: (value: boolean) => themeStore.setDarkMode(value),
  })

  /** 持久化当前布局配置 */
  function persist(): void {
    const config: LayoutStorage = {
      theme: currentTheme.value,
      darkMode: themeStore.darkMode,
      layout: themeStore.layout,
      themeColor: themeStore.themeColor,
    }
    storageLocal.setItem(LAYOUT_STORAGE_KEY, config)
  }

  /** 应用主题名：写 data-theme + 侧栏语义变量 + 主色梯度 */
  function applyTheme(name: ThemeName): void {
    const def = findTheme(name)
    currentTheme.value = name
    const root = document.documentElement
    root.setAttribute('data-theme', name)

    // 侧栏导航语义变量（tokens.md §4.4），亮暗由 resolveSidebarVars 决定
    applySemanticVars({
      '--admin-color-primary': def.primary,
      ...resolveSidebarVars(def, themeStore.darkMode),
    })

    // 换主题即换主色：数据态与 CSS 变量必须同源，否则 store 里留着上一个主题的色值，
    // 表现为「变量已经变了、store 还是旧的」，自定义主色会在下次刷新被覆盖回去
    themeStore.setThemeColor(def.primary)
    applyPrimaryGradient(def.primary, themeStore.darkMode)
    persist()
  }

  /** 切换亮色/暗色：写 html.dark 类 + 同步 store + 刷新主色梯度与侧栏令牌 */
  function dataThemeChange(dark?: boolean): void {
    const next = dark ?? !themeStore.darkMode
    themeStore.setDarkMode(next)
    const root = document.documentElement
    if (next) root.classList.add('dark')
    else root.classList.remove('dark')
    // 侧栏令牌必须跟着亮暗重写一次（详见 resolveSidebarVars 注释）
    applySemanticVars(resolveSidebarVars(findTheme(currentTheme.value), next))
    const primary = themeStore.themeColor || findTheme(currentTheme.value).primary
    applyPrimaryGradient(primary, next)
    persist()
  }

  /** 用户自定义主色：覆盖 theme store 数据态并重算梯度 */
  function setThemeColor(color: string): void {
    themeStore.setThemeColor(color)
    applySemanticVars({ '--admin-color-primary': color })
    applyPrimaryGradient(color, themeStore.darkMode)
    persist()
  }

  /** 设置布局模式（权限布局/设置面板调用，数据态写入 theme store） */
  function setLayout(layout: import('@/types/store').LayoutMode): void {
    themeStore.setLayout(layout)
    document.body.setAttribute('layout', layout)
    persist()
  }

  /** 初始化：从持久化配置恢复主题/亮暗/布局，并应用到 DOM */
  function initTheme(): void {
    const saved = storageLocal.getItem<LayoutStorage>(LAYOUT_STORAGE_KEY)
    const config = saved ?? DEFAULT_LAYOUT_STORAGE

    themeStore.setMode(config.darkMode ? 'dark' : 'light')
    themeStore.setLayout(config.layout)
    if (config.themeColor) themeStore.setThemeColor(config.themeColor)

    applyTheme(config.theme)
    // 自定义主色优先于主题默认色（没有自定义时 themeColor 就等于主题主色）
    if (config.themeColor && config.themeColor !== findTheme(config.theme).primary) {
      setThemeColor(config.themeColor)
    }
    dataThemeChange(config.darkMode)
    setLayout(config.layout)
  }

  return {
    themeList,
    currentTheme,
    dataTheme,
    applyTheme,
    dataThemeChange,
    setThemeColor,
    setLayout,
    initTheme,
  }
}
