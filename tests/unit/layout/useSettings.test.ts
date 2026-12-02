/**
 * 系统设置持久化：固定页头、折叠文字、混合模式二级栏的固定状态与宽度、字号档位。
 * 这些值刷新后必须保持用户上次的选择，否则布局会"自己变回去"。
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import {
  DEFAULT_SETTINGS_STORAGE,
  FONT_SIZE_OPTIONS,
  MIX_SECONDARY_MAX_WIDTH,
  MIX_SECONDARY_MIN_WIDTH,
  applyFontSize,
  clampFontSize,
  clampWidth,
  useSettings,
} from '@/layout/hooks/useSettings'
import { useSettingsStore } from '@/store/modules/settings'
import { storageLocal } from '@/utils/storage'

const KEY = 'z-admin:settings'

/**
 * 用真实 pinia（非 testing）跑：$subscribe 回写是持久化的核心链路。
 * pinia 只能建一次——订阅是模块级单例，绑在第一个激活的实例上。
 */
beforeAll(() => {
  setActivePinia(createPinia())
})

beforeEach(() => {
  storageLocal.removeItem(KEY)
  document.documentElement.style.removeProperty('zoom')
})

afterEach(() => vi.restoreAllMocks())

describe('layout / 设置持久化', () => {
  it('恢复混合模式二级栏的固定状态与宽度', () => {
    storageLocal.setItem(KEY, {
      ...DEFAULT_SETTINGS_STORAGE,
      mixSecondaryPinned: false,
      mixSecondaryWidth: 268,
    })
    const settings = useSettings()
    settings.initSettings()

    const store = useSettingsStore()
    expect(store.mixSecondaryPinned).toBe(false)
    expect(store.mixSecondaryWidth).toBe(268)
  })

  it('旧数据缺少二级栏字段时回退默认（固定 200px）', () => {
    const legacy: Record<string, unknown> = { ...DEFAULT_SETTINGS_STORAGE }
    delete legacy.mixSecondaryPinned
    delete legacy.mixSecondaryWidth
    storageLocal.setItem(KEY, legacy)

    useSettings().initSettings()

    const store = useSettingsStore()
    expect(store.mixSecondaryPinned).toBe(true)
    expect(store.mixSecondaryWidth).toBe(200)
    expect(store.fontSizeScale).toBe(1)
  })

  it('越界宽度在恢复时被收敛到合法区间', () => {
    storageLocal.setItem(KEY, { ...DEFAULT_SETTINGS_STORAGE, mixSecondaryWidth: 9999 })
    useSettings().initSettings()
    expect(useSettingsStore().mixSecondaryWidth).toBe(MIX_SECONDARY_MAX_WIDTH)

    storageLocal.setItem(KEY, { ...DEFAULT_SETTINGS_STORAGE, mixSecondaryWidth: 10 })
    useSettings().initSettings()
    expect(useSettingsStore().mixSecondaryWidth).toBe(MIX_SECONDARY_MIN_WIDTH)
  })

  it('改动会即时回写到 localStorage', async () => {
    useSettings().initSettings()
    const store = useSettingsStore()

    store.changeSetting('mixSecondaryPinned', false)
    store.changeSetting('mixSecondaryWidth', 240)
    store.changeSetting('fontSizeScale', 1.15)
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))

    const saved = storageLocal.getItem<{
      mixSecondaryPinned: boolean
      mixSecondaryWidth: number
      fontSizeScale: number
    }>(KEY)
    expect(saved?.mixSecondaryPinned).toBe(false)
    expect(saved?.mixSecondaryWidth).toBe(240)
    expect(saved?.fontSizeScale).toBe(1.15)
  })

  it('clampWidth 对非法值回退默认宽度', () => {
    expect(clampWidth(Number.NaN)).toBe(DEFAULT_SETTINGS_STORAGE.mixSecondaryWidth)
    expect(clampWidth(200.4)).toBe(200)
    expect(clampWidth(1000)).toBe(MIX_SECONDARY_MAX_WIDTH)
  })

  it('字号档位在恢复时收敛并写入根节点，默认档不留下行内样式', () => {
    // 前面用例把 store 调到了 1.15，先回到默认档，确保这里的变化能触发 watch
    useSettingsStore().changeSetting('fontSizeScale', 1)
    // jsdom 的 CSSStyleDeclaration 不识别 zoom，断言样式 API 调用而不是最终样式值
    const setProperty = vi.spyOn(document.documentElement.style, 'setProperty')
    const removeProperty = vi.spyOn(document.documentElement.style, 'removeProperty')

    storageLocal.setItem(KEY, { ...DEFAULT_SETTINGS_STORAGE, fontSizeScale: 1.15 })
    useSettings().initSettings()
    expect(useSettingsStore().fontSizeScale).toBe(1.15)
    expect(setProperty).toHaveBeenCalledWith('zoom', '1.15')
    // 视口单位补偿变量必须与 zoom 同源，否则 100vh 元素在缩小时留白
    expect(setProperty).toHaveBeenCalledWith('--admin-font-zoom', '1.15')

    storageLocal.setItem(KEY, { ...DEFAULT_SETTINGS_STORAGE, fontSizeScale: 99 })
    useSettings().initSettings()
    expect(useSettingsStore().fontSizeScale).toBe(1.5)
    expect(setProperty).toHaveBeenCalledWith('zoom', '1.5')
    expect(setProperty).toHaveBeenCalledWith('--admin-font-zoom', '1.5')

    applyFontSize(DEFAULT_SETTINGS_STORAGE.fontSizeScale)
    expect(removeProperty).toHaveBeenCalledWith('zoom')
    expect(removeProperty).toHaveBeenCalledWith('--admin-font-zoom')
  })

  it('clampFontSize 对非法值回退默认，对越界值收敛并保留两位小数', () => {
    expect(clampFontSize(Number.NaN)).toBe(DEFAULT_SETTINGS_STORAGE.fontSizeScale)
    expect(clampFontSize(0.8567)).toBe(0.86)
    expect(clampFontSize(9)).toBe(1.5)
    expect(clampFontSize(-1)).toBe(0.8)
  })

  it('缩放档按字号比例修正 Transfer 浮层宽度，且不重复放大', async () => {
    // 观察者读 store 的当前档位，不能沿用上一条用例留下的 1.5
    useSettingsStore().changeSetting('fontSizeScale', 1.3)
    applyFontSize(1.3)
    const dropdown = document.createElement('div')
    dropdown.className = 'ivu-select-dropdown-transfer'
    document.body.appendChild(dropdown)
    // 库实际写的是 min-width
    dropdown.style.setProperty('min-width', '309px')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(dropdown.style.minWidth).toBe('401.7px')

    // 第二次观察是自身写回触发的，不得再乘一次比例
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(dropdown.style.minWidth).toBe('401.7px')
    dropdown.remove()

    // 标准档不干预浮层
    useSettingsStore().changeSetting('fontSizeScale', 1)
    const plain = document.createElement('div')
    plain.style.setProperty('min-width', '100px')
    document.body.appendChild(plain)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(plain.style.minWidth).toBe('100px')
    plain.remove()

    // 缩放档下只处理 Transfer 浮层，普通元素不动
    useSettingsStore().changeSetting('fontSizeScale', 1.3)
    const other = document.createElement('div')
    other.className = 'other-overlay'
    other.style.setProperty('min-width', '100px')
    document.body.appendChild(other)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(other.style.minWidth).toBe('100px')
    other.remove()
  })

  it('字号档位覆盖常用区间且默认档为 1', () => {
    expect(FONT_SIZE_OPTIONS.map(option => option.value)).toEqual([0.85, 1, 1.15, 1.3])
    expect(FONT_SIZE_OPTIONS[1].label).toBe('标准')
  })
})
