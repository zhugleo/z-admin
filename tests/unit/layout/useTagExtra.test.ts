/**
 * useTag 补充分支：showTags / activeTagPath / normalTagCount 三个派生值，
 * 以及「关闭其他标签」转发到 store 的行为。
 */
import { defineComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { useTag } from '@/layout/hooks/useTag'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const affixTag = { path: '/welcome', name: 'Welcome', meta: { title: '首页', affix: true } }
const normalTag = { path: '/a', name: 'A', meta: { title: 'A' } }
const fixedTag = { path: '/b', name: 'B', meta: { title: 'B', fixedTag: true } }

const routes = [
  { path: '/', name: 'Home', component: { template: '<div />' }, meta: { title: '首页' } },
  {
    path: '/welcome',
    name: 'Welcome',
    component: { template: '<div />' },
    meta: { title: '首页' },
  },
  { path: '/a', name: 'A', component: { template: '<div />' }, meta: { title: 'A' } },
  { path: '/b', name: 'B', component: { template: '<div />' }, meta: { title: 'B' } },
]

const Host = defineComponent({
  name: 'TagHookHost',
  setup() {
    return { tag: useTag() }
  },
  render: () => null,
})

async function mountHost(initialState: Record<string, unknown>) {
  const { wrapper, router } = await mountWithPlugins(Host, {
    routes,
    stubActions: false,
    initialState,
  })
  const tag = (wrapper.vm as unknown as { tag: ReturnType<typeof useTag> }).tag
  return { wrapper, router, tag }
}

describe('useTag / 派生状态', () => {
  it('showTags 由 settings.hideTabs 反向决定', async () => {
    const { tag } = await mountHost({
      multiTags: { multiTags: [affixTag] },
      settings: { hideTabs: false },
    })
    expect(tag.showTags.value).toBe(true)
  })

  it('hideTabs 为 true 时隐藏标签栏', async () => {
    const { tag } = await mountHost({
      multiTags: { multiTags: [affixTag] },
      settings: { hideTabs: true },
    })
    expect(tag.showTags.value).toBe(false)
  })

  it('activeTagPath 跟随当前路由', async () => {
    const { tag, router } = await mountHost({ multiTags: { multiTags: [affixTag] } })
    await router.push('/a')
    expect(tag.activeTagPath.value).toBe('/a')
  })

  it('normalTagCount 不计常驻标签', async () => {
    const { tag } = await mountHost({
      multiTags: { multiTags: [affixTag, normalTag, fixedTag] },
    })
    expect(tag.normalTagCount.value).toBe(2)
  })

  it('closeOtherTags 收敛为「当前页 + 常驻/固定标签」', async () => {
    const { tag } = await mountHost({
      multiTags: { multiTags: [affixTag, normalTag, fixedTag] },
    })

    tag.closeOtherTags('/a')
    expect(tag.multiTags.value.map(item => item.path)).toEqual(['/welcome', '/a', '/b'])
  })
})
