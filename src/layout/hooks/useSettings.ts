/**
 * 系统设置 hook：settings store 的读写 + localStorage 持久化。
 *
 * 持久化模式与 useDataThemeChange 一致（storageLocal + 显式 key）：
 * - initSettings() 恢复持久化配置到 store；
 * - 通过 pinia $subscribe 监听 store 变化即时回写，业务组件只改 store。
 * - 标签页缓存开关归 multiTags store（multiTagsCache），一并纳入本配置。
 * - 字号档位改动后同步写 <html>，登录页/布局页共用同一套字号。
 */
import { watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import { useSettingsStore } from '@/store/modules/settings'
import { storageLocal } from '@/utils/storage'

/** localStorage 中系统设置的键（与主题 z-admin:layout 同命名空间风格） */
const SETTINGS_STORAGE_KEY = 'z-admin:settings'

/** 字号档位（设置抽屉复用；1 表示保留 14px 基准，不改浏览器默认行为） */
export const FONT_SIZE_OPTIONS: Array<{ label: string; value: number }> = [
  { label: '较小', value: 0.85 },
  { label: '标准', value: 1 },
  { label: '较大', value: 1.15 },
  { label: '特大', value: 1.3 },
]

/** 字号缩放上下限：过小说不清，过大挤压内容区 */
const FONT_SIZE_MIN = 0.8
const FONT_SIZE_MAX = 1.5

/** 持久化的设置数据态 */
export interface SettingsStorage {
  /** 固定页头 */
  fixedHeader: boolean
  /** 隐藏标签页 */
  hideTabs: boolean
  /** 显示 Logo */
  showLogo: boolean
  /** 全局页面缓存 */
  keepAlive: boolean
  /** 标签页持久化缓存 */
  multiTagsCache: boolean
  /** 折叠窄栏是否显示文字 */
  collapseShowText: boolean
  /** 左侧混合模式二级栏是否固定 */
  mixSecondaryPinned: boolean
  /** 左侧混合模式二级栏宽度（px） */
  mixSecondaryWidth: number
  /** 界面字号缩放比例 */
  fontSizeScale: number
}

/** 默认设置（与 settings store 初始值一致） */
export const DEFAULT_SETTINGS_STORAGE: SettingsStorage = {
  fixedHeader: true,
  hideTabs: false,
  showLogo: true,
  keepAlive: true,
  multiTagsCache: false,
  collapseShowText: false,
  mixSecondaryPinned: true,
  mixSecondaryWidth: 200,
  fontSizeScale: 1,
}

/** 二级栏宽度上下限：过窄放不下图标+文字，过宽挤压内容区 */
export const MIX_SECONDARY_MIN_WIDTH = 168
export const MIX_SECONDARY_MAX_WIDTH = 320

/** 宽度收敛到合法区间（持久化数据可能被手改成越界值） */
export function clampWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_SETTINGS_STORAGE.mixSecondaryWidth
  return Math.min(MIX_SECONDARY_MAX_WIDTH, Math.max(MIX_SECONDARY_MIN_WIDTH, Math.round(width)))
}

/** 字号比例收敛到合法区间（保留两位小数，避免浮点尾数写进样式） */
export function clampFontSize(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_SETTINGS_STORAGE.fontSizeScale
  const clamped = Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, scale))
  return Math.round(clamped * 100) / 100
}

/**
 * Transfer 浮层（Select / Cascader / DatePicker）由库用 offsetWidth 写入宽度。
 * offsetWidth 是未缩放的 CSS px，桥接层已用 zoom 抵消浮层定位的二次缩放，
 * 宽度就必须乘回字号比例，否则下拉比输入框宽（缩小档）或窄（放大档）。
 */
const dropdownWidthAdjusted = new WeakMap<HTMLElement, string>()
let dropdownWidthObserver: MutationObserver | null = null

function ensureDropdownWidthFix(): void {
  if (dropdownWidthObserver || typeof MutationObserver === 'undefined') return
  dropdownWidthObserver = new MutationObserver(mutations => {
    const scale = useSettingsStore().fontSizeScale
    if (scale === 1) return
    for (const mutation of mutations) {
      const el = mutation.target
      if (!(el instanceof HTMLElement) || !el.classList.contains('ivu-select-dropdown-transfer')) {
        continue
      }
      for (const prop of ['min-width', 'width']) {
        const value = el.style.getPropertyValue(prop)
        // 回调里写回的样式会再次触发观察，用 WeakMap 记住已修正值，避免无限放大
        if (!value.endsWith('px') || dropdownWidthAdjusted.get(el) === `${prop}:${value}`) continue
        const raw = Number.parseFloat(value)
        if (!Number.isFinite(raw)) continue
        const next = `${Math.round(raw * scale * 100) / 100}px`
        el.style.setProperty(prop, next)
        dropdownWidthAdjusted.set(el, `${prop}:${next}`)
      }
    }
  })
  dropdownWidthObserver.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ['style'],
  })
}

/**
 * 把字号比例应用到根节点。
 * 用 zoom 而不是改 html font-size：Tailwind 的 text-[13px] 与 view-ui-plus 的字号都是固定 px，
 * rem 基准只会影响一小部分工具类；zoom 一处生效，Teleport 到 body 的浮层也跟着缩放。
 */
export function applyFontSize(scale: number): void {
  const root = document.documentElement
  if (scale === DEFAULT_SETTINGS_STORAGE.fontSizeScale) {
    root.style.removeProperty('zoom')
    root.style.removeProperty('--admin-font-zoom')
    return
  }
  root.style.setProperty('zoom', String(scale))
  // 视口单位（100vh）不随 zoom 缩放，布局里用这个变量补偿：calc(100vh / var(--admin-font-zoom))
  root.style.setProperty('--admin-font-zoom', String(scale))
  ensureDropdownWidthFix()
}

/** 收集当前设置快照（store 为单例，可在任意处调用） */
function snapshot(): SettingsStorage {
  const {
    fixedHeader,
    hideTabs,
    showLogo,
    keepAlive,
    collapseShowText,
    mixSecondaryPinned,
    mixSecondaryWidth,
    fontSizeScale,
  } = storeToRefs(useSettingsStore())
  const { multiTagsCache } = storeToRefs(useMultiTagsStore())
  return {
    fixedHeader: fixedHeader.value,
    hideTabs: hideTabs.value,
    showLogo: showLogo.value,
    keepAlive: keepAlive.value,
    multiTagsCache: multiTagsCache.value,
    collapseShowText: collapseShowText.value,
    mixSecondaryPinned: mixSecondaryPinned.value,
    mixSecondaryWidth: mixSecondaryWidth.value,
    fontSizeScale: fontSizeScale.value,
  }
}

/** 持久化当前设置 */
function persist(): void {
  storageLocal.setItem(SETTINGS_STORAGE_KEY, snapshot())
}

/** store 变化时即时回写（订阅全局只建立一次） */
let subscribed = false
function ensureSubscribe(): void {
  if (subscribed) return
  subscribed = true
  const settingsStore = useSettingsStore()
  settingsStore.$subscribe(() => persist())
  useMultiTagsStore().$subscribe(() => persist())
  // 字号初始化与后续档位切换都走这一个入口，避免各组件各写一次 DOM
  watch(
    () => settingsStore.fontSizeScale,
    value => applyFontSize(value),
    { immediate: true, flush: 'sync' },
  )
}

export function useSettings() {
  const settingsStore = useSettingsStore()
  const multiTagsStore = useMultiTagsStore()
  const {
    fixedHeader,
    hideTabs,
    showLogo,
    keepAlive,
    collapseShowText,
    mixSecondaryPinned,
    mixSecondaryWidth,
    fontSizeScale,
  } = storeToRefs(settingsStore)
  const { multiTagsCache } = storeToRefs(multiTagsStore)

  /** 初始化：恢复持久化配置并建立变更订阅 */
  function initSettings(): void {
    const saved = storageLocal.getItem<SettingsStorage>(SETTINGS_STORAGE_KEY)
    if (saved) {
      settingsStore.changeSetting('fixedHeader', saved.fixedHeader)
      settingsStore.changeSetting('hideTabs', saved.hideTabs)
      settingsStore.changeSetting('showLogo', saved.showLogo)
      settingsStore.changeSetting('keepAlive', saved.keepAlive)
      // 旧版本持久化数据可能缺少后加的字段，逐项回退到默认值
      settingsStore.changeSetting('collapseShowText', saved.collapseShowText ?? false)
      settingsStore.changeSetting('mixSecondaryPinned', saved.mixSecondaryPinned ?? true)
      settingsStore.changeSetting(
        'mixSecondaryWidth',
        clampWidth(saved.mixSecondaryWidth ?? DEFAULT_SETTINGS_STORAGE.mixSecondaryWidth),
      )
      settingsStore.changeSetting(
        'fontSizeScale',
        clampFontSize(saved.fontSizeScale ?? DEFAULT_SETTINGS_STORAGE.fontSizeScale),
      )
      multiTagsStore.setMultiTagsCache(saved.multiTagsCache)
    } else {
      persist()
    }
    ensureSubscribe()
  }

  return {
    fixedHeader,
    hideTabs,
    showLogo,
    keepAlive,
    collapseShowText,
    mixSecondaryPinned,
    mixSecondaryWidth,
    fontSizeScale,
    multiTagsCache,
    initSettings,
    persist,
  }
}
