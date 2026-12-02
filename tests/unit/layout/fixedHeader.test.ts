/**
 * 固定页头回归：开关必须真正改变布局滚动结构。
 * 只改 store 而不切根容器 class 的话，页头会永远钉在视口顶部，开关形同虚设。
 */
import { defineComponent, h, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import Layout from '@/layout/index.vue'
import { useSettingsStore } from '@/store/modules/settings'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

/** 用真实 class 的轻量替身，便于测量布局滚动时页头的位置变化 */
const NavbarStub = defineComponent({
  name: 'LayNavbar',
  render: () => h('header', { class: 'lay-navbar' }),
})
const HorizontalStub = defineComponent({
  name: 'NavHorizontal',
  render: () => h('header', { class: 'horizontal-header' }),
})
const MixStub = defineComponent({
  name: 'NavMix',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'mix-layout' }, slots.default?.()),
})

const stubs = {
  LayNavbar: NavbarStub,
  LayPanel: true,
  LayTag: true,
  LayContent: true,
  LaySetting: true,
  NavVertical: true,
  NavHorizontal: HorizontalStub,
  NavMix: MixStub,
}

async function mountLayout(fixedHeader: boolean) {
  return mountWithPlugins(Layout, {
    stubs,
    initialState: {
      settings: { fixedHeader },
      theme: { layout: 'vertical' },
      app: { device: 'desktop' },
    },
  })
}

describe('layout / 固定页头', () => {
  it('默认固定时根容器保持内容区滚动', async () => {
    const { wrapper } = await mountLayout(true)
    expect(wrapper.find('.layout-wrapper').classes()).not.toContain('no-fixed-header')
  })

  it('关闭后切换为整页滚动，重新开启可恢复', async () => {
    const { wrapper, pinia } = await mountLayout(true)
    const settings = useSettingsStore(pinia)

    settings.fixedHeader = false
    await nextTick()
    expect(wrapper.find('.layout-wrapper').classes()).toContain('no-fixed-header')

    settings.fixedHeader = true
    await nextTick()
    expect(wrapper.find('.layout-wrapper').classes()).not.toContain('no-fixed-header')
  })

  it('持久化的关闭状态在挂载后直接生效', async () => {
    const { wrapper } = await mountLayout(false)
    expect(wrapper.find('.layout-wrapper').classes()).toContain('no-fixed-header')
  })
})
