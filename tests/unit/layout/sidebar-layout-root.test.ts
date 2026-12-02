/**
 * 布局根容器：三种布局模式的模板分支、移动端遮罩、以及窗口尺寸响应。
 * 重量级子组件全部 stub，只保留 Layout 自身的结构与 store 调用行为。
 */
import { defineComponent, h, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import Layout from '@/layout/index.vue'
import { useAppStore } from '@/store/modules/app'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** NavMix 的插槽里还装着顶栏/标签页/内容，stub 必须透传默认插槽才能渲染这些分支 */
const SlotStub = defineComponent({
  name: 'SlotStub',
  setup(_props, { slots }) {
    return () => h('div', slots.default?.())
  },
})

const childStubs = {
  LayNavbar: true,
  LayPanel: true,
  LayTag: true,
  LayContent: true,
  LaySetting: true,
  NavVertical: true,
  NavHorizontal: true,
  NavMix: SlotStub,
}

interface LayoutOptions {
  layout?: 'vertical' | 'mix' | 'horizontal'
  device?: 'desktop' | 'mobile'
  opened?: boolean
  hiddenSideBar?: boolean
}

function mountLayout(options: LayoutOptions = {}) {
  return mountWithPlugins(Layout, {
    stubs: childStubs,
    initialState: {
      theme: { layout: options.layout ?? 'vertical' },
      app: {
        device: options.device ?? 'desktop',
        sidebar: { opened: options.opened ?? true, isClickCollapse: false },
      },
      settings: {
        hiddenSideBar: options.hiddenSideBar ?? false,
        fixedHeader: true,
        showLogo: true,
        collapseShowText: false,
      },
    },
  })
}

/** 让布局根节点报告指定宽度，再触发 window resize */
async function resizeTo(
  wrapper: Awaited<ReturnType<typeof mountLayout>>['wrapper'],
  width: number,
) {
  Object.defineProperty(wrapper.element, 'clientWidth', { configurable: true, value: width })
  window.dispatchEvent(new Event('resize'))
  await nextTick()
}

describe('layout / 根容器布局模式', () => {
  it('vertical：左侧竖向侧栏 + 顶栏 + 标签页 + 内容', async () => {
    const { wrapper } = await mountLayout({ layout: 'vertical' })

    expect(wrapper.find('.layout-vertical').exists()).toBe(true)
    expect(wrapper.find('lay-navbar-stub').exists()).toBe(true)
    expect(wrapper.find('lay-panel-stub').exists()).toBe(false)
    expect(wrapper.find('lay-tag-stub').exists()).toBe(true)
    expect(wrapper.find('lay-content-stub').exists()).toBe(true)
    expect(wrapper.find('.layout-main').exists()).toBe(true)
  })

  it('mix：双菜单包裹顶栏、标签页与内容', async () => {
    const { wrapper } = await mountLayout({ layout: 'mix' })

    const mix = wrapper.find('.layout-mix-full')
    expect(mix.exists()).toBe(true)
    expect(mix.find('lay-navbar-stub').exists()).toBe(true)
    expect(mix.find('lay-tag-stub').exists()).toBe(true)
    expect(mix.find('lay-content-stub').exists()).toBe(true)
    // 双菜单自带内容容器，不再额外渲染 .layout-main
    expect(wrapper.find('.layout-main').exists()).toBe(false)
  })

  it('horizontal：顶部横向菜单 + 独立内容列', async () => {
    const { wrapper } = await mountLayout({ layout: 'horizontal' })

    expect(wrapper.find('nav-horizontal-stub').exists()).toBe(true)
    expect(wrapper.find('.layout-horizontal').exists()).toBe(true)
    expect(wrapper.find('.layout-main').exists()).toBe(true)
    expect(wrapper.find('.layout-main lay-tag-stub').exists()).toBe(true)
    expect(wrapper.find('.layout-main lay-content-stub').exists()).toBe(true)
    expect(wrapper.find('.layout-vertical').exists()).toBe(false)
  })

  it('隐藏侧栏时用面板占位，不再渲染侧栏与顶栏', async () => {
    const { wrapper } = await mountLayout({ layout: 'vertical', hiddenSideBar: true })

    expect(wrapper.find('.layout-vertical').exists()).toBe(false)
    expect(wrapper.find('lay-navbar-stub').exists()).toBe(false)
    expect(wrapper.find('lay-panel-stub').exists()).toBe(true)
  })

  it('移动端侧栏展开时出现遮罩，点击遮罩收起侧栏', async () => {
    const { wrapper, pinia } = await mountLayout({
      layout: 'vertical',
      device: 'mobile',
      opened: true,
    })
    const appStore = useAppStore(pinia)
    const setOpened = vi.mocked(appStore.setSidebarOpened)

    const mask = wrapper.find('.layout-mask')
    expect(mask.exists()).toBe(true)

    // 挂载时的 onResize 也会调用 setSidebarOpened，先清空以确认是遮罩触发的
    setOpened.mockClear()
    await mask.trigger('click')

    expect(setOpened).toHaveBeenCalledTimes(1)
    expect(setOpened).toHaveBeenCalledWith(false)
  })
})

describe('layout / 根容器响应式', () => {
  it('宽屏恢复桌面端，超过 990px 自动展开侧栏', async () => {
    const { wrapper, pinia } = await mountLayout()
    const appStore = useAppStore(pinia)
    const setDevice = vi.mocked(appStore.setDevice)
    const setOpened = vi.mocked(appStore.setSidebarOpened)
    const setViewport = vi.mocked(appStore.setViewportSize)
    setDevice.mockClear()
    setOpened.mockClear()
    setViewport.mockClear()

    await resizeTo(wrapper, 1200)

    expect(setDevice).toHaveBeenCalledWith('desktop')
    expect(setOpened).toHaveBeenCalledWith(true)
    expect(setViewport).toHaveBeenCalledWith(1200, window.innerHeight)
  })

  it('窄屏切换为移动端并收起侧栏', async () => {
    const { wrapper, pinia } = await mountLayout()
    const appStore = useAppStore(pinia)
    const setDevice = vi.mocked(appStore.setDevice)
    const setOpened = vi.mocked(appStore.setSidebarOpened)
    setDevice.mockClear()
    setOpened.mockClear()

    await resizeTo(wrapper, 500)

    expect(setDevice).toHaveBeenCalledWith('mobile')
    expect(setOpened).toHaveBeenCalledWith(false)
  })
})
