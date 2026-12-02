/**
 * 顶栏通知面板与系统设置抽屉：
 * - lay-notice：未读角标统计、三页签切换、单条已读/全部已读、点击外部收起；
 * - lay-setting：布局模式、主题风格、亮暗模式、界面显示开关与 store 联动。
 */
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import LayNotice from '@/layout/components/lay-notice/index.vue'
import LaySetting from '@/layout/components/lay-setting/index.vue'
import { useSettingEvent } from '@/layout/components/lay-navbar/event'
import { useSettingsStore } from '@/store/modules/settings'
import { useThemeStore } from '@/store/modules/theme'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const inBody = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
  document.body.querySelector<T>(selector)

const allInBody = <T extends HTMLElement = HTMLElement>(selector: string): T[] =>
  Array.from(document.body.querySelectorAll<T>(selector))

async function mountNotice() {
  const { wrapper, pinia } = await mountWithPlugins(LayNotice)
  return { wrapper, pinia }
}

async function mountSetting() {
  const events = useSettingEvent()
  events.openSetting()
  const { wrapper, pinia } = await mountWithPlugins(LaySetting, {
    // 用真实 actions：设置项写 store 后可断言最终状态，而非仅断言调用
    stubActions: false,
    initialState: {
      theme: { layout: 'vertical', darkMode: false, themeColor: '' },
      settings: {
        fixedHeader: true,
        collapseShowText: false,
        hideTabs: false,
        showLogo: true,
        keepAlive: true,
        fontSizeScale: 1,
      },
      multiTags: { multiTagsCache: false },
    },
  })
  await flushPromises()
  return { wrapper, pinia, events }
}

/** 通知列表在组件根节点内（面板未 Teleport） */
const noticeItems = (wrapper: Awaited<ReturnType<typeof mountNotice>>['wrapper']): HTMLElement[] =>
  wrapper.findAll<HTMLElement>('.lay-notice__list li').map(item => item.element)

beforeEach(() => {
  useSettingEvent().closeSetting()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.classList.remove('dark')
  document.documentElement.removeAttribute('style')
  document.body.removeAttribute('layout')
})

describe('layout / 顶栏通知面板', () => {
  it('角标统计三个页签的未读总数', async () => {
    const { wrapper } = await mountNotice()
    expect(wrapper.find('.lay-notice__badge').text()).toBe('5')
  })

  it('点击铃铛打开面板，默认通知页展示标题、描述与已读态', async () => {
    const { wrapper } = await mountNotice()
    await wrapper.find('.lay-notice__trigger').trigger('click')

    expect(wrapper.find('.lay-notice__panel').exists()).toBe(true)
    expect(wrapper.findAll('.lay-notice__tab')).toHaveLength(3)
    const items = noticeItems(wrapper)
    expect(items).toHaveLength(3)
    expect(items[0].querySelector('.lay-notice__item-title')?.textContent?.trim()).toBe(
      '系统上线通知',
    )
    expect(items[0].querySelector('.lay-notice__item-desc')?.textContent?.trim()).toContain(
      'P3 组件阶段',
    )
    // 第三条数据自带 read: true
    expect(items[2].classList.contains('is-read')).toBe(true)
    expect(items[0].classList.contains('is-read')).toBe(false)
  })

  it('切换页签展示对应列表，并标出仍有未读的页签', async () => {
    const { wrapper } = await mountNotice()
    await wrapper.find('.lay-notice__trigger').trigger('click')
    expect(wrapper.findAll('.lay-notice__dot')).toHaveLength(3)

    const tabs = wrapper.findAll('.lay-notice__tab')
    await tabs[1].trigger('click')
    expect(tabs[1].classes()).toContain('is-active')
    expect(noticeItems(wrapper).map(el => el.textContent)).toEqual([
      expect.stringContaining('张三'),
      expect.stringContaining('李四'),
    ])

    await tabs[2].trigger('click')
    expect(noticeItems(wrapper)).toHaveLength(2)
    expect(noticeItems(wrapper)[0].textContent).toContain('审批待办')
  })

  it('点击单条通知标记已读并同步角标/红点', async () => {
    const { wrapper } = await mountNotice()
    await wrapper.find('.lay-notice__trigger').trigger('click')

    noticeItems(wrapper)[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(noticeItems(wrapper)[0].classList.contains('is-read')).toBe(true)
    expect(wrapper.find('.lay-notice__badge').text()).toBe('4')
    expect(wrapper.findAll('.lay-notice__dot')).toHaveLength(3)
  })

  it('全部已读只作用于当前页签，三页签依次读完角标消失', async () => {
    const { wrapper } = await mountNotice()
    await wrapper.find('.lay-notice__trigger').trigger('click')

    // 通知页全部已读：角标 5 → 3，通知页签红点消失
    await wrapper.find('.lay-notice__read-all').trigger('click')
    expect(wrapper.find('.lay-notice__badge').text()).toBe('3')
    expect(wrapper.findAll('.lay-notice__dot')).toHaveLength(2)

    const tabs = wrapper.findAll('.lay-notice__tab')
    await tabs[1].trigger('click')
    await wrapper.find('.lay-notice__read-all').trigger('click')
    expect(wrapper.find('.lay-notice__badge').text()).toBe('2')

    await tabs[2].trigger('click')
    await wrapper.find('.lay-notice__read-all').trigger('click')
    expect(wrapper.find('.lay-notice__badge').exists()).toBe(false)
  })

  it('点击面板外部收起，点击面板内部保持打开', async () => {
    const { wrapper } = await mountNotice()
    document.body.appendChild(wrapper.element)
    await wrapper.find('.lay-notice__trigger').trigger('click')

    wrapper
      .find('.lay-notice__head')
      .element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(wrapper.find('.lay-notice__panel').exists()).toBe(true)

    document.body.click()
    await nextTick()
    expect(wrapper.find('.lay-notice__panel').exists()).toBe(false)
  })

  it('再次点击铃铛收起面板', async () => {
    const { wrapper } = await mountNotice()
    const trigger = wrapper.find('.lay-notice__trigger')
    await trigger.trigger('click')
    await trigger.trigger('click')
    expect(wrapper.find('.lay-notice__panel').exists()).toBe(false)
  })
})

describe('layout / 系统设置抽屉', () => {
  it('settingOpen 打开后渲染抽屉骨架与三张布局图示卡片', async () => {
    await mountSetting()
    const mask = inBody('.lay-setting-mask')
    expect(mask).not.toBeNull()
    expect(mask?.getAttribute('aria-label')).toBe('系统设置')
    expect(inBody('.lay-setting-head')?.textContent).toContain('系统设置')
    expect(allInBody('.lay-setting-section h4').map(el => el.textContent)).toEqual([
      '布局模式',
      '主题风格',
      '亮暗模式',
      '字体大小',
      '界面显示',
    ])
    const cards = allInBody<HTMLButtonElement>('[data-testid^="layout-mode-"]')
    expect(cards.map(el => el.textContent?.trim())).toEqual([
      '左侧菜单模式',
      '左侧菜单混合模式',
      '顶部菜单模式',
    ])
    expect(cards.map(el => el.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false'])
    const fontSegments =
      allInBody<HTMLElement>('.lay-setting-font-size')[0].querySelectorAll('.re-segmented__item')
    expect(Array.from(fontSegments).map(el => el.textContent?.trim())).toEqual([
      '较小',
      '标准',
      '较大',
      '特大',
    ])
  })

  it('悬停布局图示卡片展示菜单分布说明', async () => {
    await mountSetting()
    const card = inBody<HTMLButtonElement>('[data-testid="layout-mode-mix"]')!
    const popper = allInBody<HTMLElement>('.lay-setting-tooltip.ivu-tooltip-popper').find(el =>
      el.textContent?.includes('左侧放一级和二级菜单'),
    )!
    expect(popper.classList.contains('ivu-tooltip-transfer')).toBe(true)
    expect(popper.style.display).toBe('none')

    card.closest<HTMLElement>('.ivu-tooltip')!.dispatchEvent(new MouseEvent('mouseenter'))
    await new Promise(resolve => setTimeout(resolve, 20))
    await nextTick()

    expect(popper.style.display).not.toBe('none')
    expect(popper.textContent).toContain('左侧放一级和二级菜单，右侧显示内容')
  })

  it('切换布局模式写入 theme store 与 body 标记', async () => {
    const { pinia } = await mountSetting()
    const themeStore = useThemeStore(pinia)

    inBody<HTMLButtonElement>('[data-testid="layout-mode-horizontal"]')!.click()
    await nextTick()
    expect(themeStore.layout).toBe('horizontal')
    expect(document.body.getAttribute('layout')).toBe('horizontal')
  })

  it('切换主题风格更新 data-theme 与当前主题按钮高亮', async () => {
    const { pinia } = await mountSetting()
    const themeStore = useThemeStore(pinia)
    const themes =
      allInBody<HTMLButtonElement>('.lay-setting-options')[0].querySelectorAll('button')
    expect(themes).toHaveLength(8)
    expect(themes[0].textContent?.trim()).toBe('亮白')

    themes[1].click()
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('default')
    expect(themeStore.themeColor).toBeTruthy()
    expect(themes[1].classList.contains('active')).toBe(true)
    expect(themes[0].classList.contains('active')).toBe(false)
  })

  it('亮暗模式切换 html.dark 与 theme store', async () => {
    const { pinia } = await mountSetting()
    const themeStore = useThemeStore(pinia)
    const buttons =
      allInBody<HTMLButtonElement>('.lay-setting-options')[1].querySelectorAll('button')

    buttons[1].click()
    await nextTick()
    expect(themeStore.darkMode).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(buttons[1].classList.contains('active')).toBe(true)

    buttons[0].click()
    await nextTick()
    expect(themeStore.darkMode).toBe(false)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(buttons[0].classList.contains('active')).toBe(true)
  })

  it('字号档位切换写入 settings store 并高亮当前档', async () => {
    const { pinia } = await mountSetting()
    const settingsStore = useSettingsStore(pinia)
    const segments =
      allInBody<HTMLElement>('.lay-setting-font-size')[0].querySelectorAll('.re-segmented__item')

    expect(settingsStore.fontSizeScale).toBe(1)
    expect(segments[1].classList.contains('is-active')).toBe(true)

    segments[2].click()
    await nextTick()
    expect(settingsStore.fontSizeScale).toBe(1.15)
    expect(segments[2].classList.contains('is-active')).toBe(true)
    expect(segments[1].classList.contains('is-active')).toBe(false)
  })

  it('界面显示开关逐项写入 settings store，标签持久化写 multiTags store', async () => {
    const { pinia } = await mountSetting()
    const settingsStore = useSettingsStore(pinia)
    const multiTagsStore = useMultiTagsStore(pinia)

    const rows = allInBody('.lay-setting-row')
    expect(rows.map(row => row.querySelector('span')?.textContent)).toEqual([
      '固定页头',
      '折叠菜单显示文字',
      '隐藏标签页',
      '显示侧栏 Logo',
      '开启页面缓存',
      '标签页持久化',
    ])
    expect(rows).toHaveLength(6)
    rows.forEach(row => expect(row.querySelector('.ivu-switch')).not.toBeNull())

    rows[0].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(settingsStore.fixedHeader).toBe(false)

    rows[1].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(settingsStore.collapseShowText).toBe(true)

    rows[2].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(settingsStore.hideTabs).toBe(true)

    rows[3].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(settingsStore.showLogo).toBe(false)

    rows[4].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(settingsStore.keepAlive).toBe(false)

    rows[5].querySelector<HTMLElement>('.ivu-switch')?.click()
    await nextTick()
    expect(multiTagsStore.multiTagsCache).toBe(true)
  })

  it('关闭按钮与遮罩点击都能收起抽屉', async () => {
    const { events } = await mountSetting()
    inBody<HTMLButtonElement>('.lay-setting-close')?.click()
    await flushPromises()
    expect(events.settingOpen.value).toBe(false)

    events.openSetting()
    await flushPromises()
    const mask = inBody('.lay-setting-mask')
    expect(mask).not.toBeNull()
    mask?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(events.settingOpen.value).toBe(false)
  })
})
