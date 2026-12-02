/**
 * 标签页 hook：新增 / 关闭 / 刷新 / 固定 / 排序，以及关闭当前标签后的相邻跳转。
 * 组件只消费本轮结果，逻辑全在这里，故直接对 hook 做单测。
 */
import { defineComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import type { RouteRecordRaw } from 'vue-router'
import { useTag } from '@/layout/hooks/useTag'
import { MAX_TAG_COUNT } from '@/store/modules/multiTags'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: { template: '<div />' }, meta: { title: '首页' } },
  {
    path: '/welcome',
    name: 'Welcome',
    component: { template: '<div />' },
    meta: { title: '首页', affix: true },
  },
  { path: '/a', name: 'A', component: { template: '<div />' }, meta: { title: 'A' } },
  { path: '/b', name: 'B', component: { template: '<div />' }, meta: { title: 'B' } },
  {
    path: '/hidden',
    name: 'Hidden',
    component: { template: '<div />' },
    meta: { title: '隐藏页', hideTag: true },
  },
  { path: '/redirect/:path(.*)', name: 'Redirect', component: { template: '<div />' } },
]

const Host = defineComponent({
  name: 'TagHost',
  setup() {
    return { tag: useTag() }
  },
  render: () => null,
})

const affixTag = { path: '/welcome', name: 'Welcome', meta: { title: '首页', affix: true } }

/** router.push 在 hook 里是 fire-and-forget，等一拍再断言路由 */
const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

async function mountTag(seed: Record<string, unknown>[] = [affixTag]) {
  const { wrapper, router, pinia } = await mountWithPlugins(Host, {
    routes,
    stubActions: false,
    initialState: { multiTags: { multiTags: seed } },
  })
  const tag = (wrapper.vm as unknown as { tag: ReturnType<typeof useTag> }).tag
  return { wrapper, router, pinia, tag }
}

describe('layout / 标签页 hook', () => {
  it('新增当前路由标签，已存在时不重复', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')

    tag.addCurrentTag()
    expect(tag.multiTags.value.map(t => t.path)).toEqual(['/welcome', '/a'])
    tag.addCurrentTag()
    expect(tag.multiTags.value.filter(t => t.path === '/a')).toHaveLength(1)
  })

  it('meta.hideTag 的页面不进标签栏', async () => {
    const { tag, router } = await mountTag()
    await router.push('/hidden')
    tag.addCurrentTag()
    expect(tag.multiTags.value.some(t => t.path === '/hidden')).toBe(false)
  })

  it('关闭当前标签后跳到相邻标签', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')
    tag.addCurrentTag()
    await router.push('/b')
    tag.addCurrentTag()

    tag.closeTag('/b')
    await flush()
    expect(tag.multiTags.value.map(t => t.path)).toEqual(['/welcome', '/a'])
    expect(router.currentRoute.value.path).toBe('/a')
  })

  it('关闭非当前标签不跳转', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')
    tag.addCurrentTag()
    await router.push('/b')
    tag.addCurrentTag()

    tag.closeTag('/a')
    expect(tag.multiTags.value.map(t => t.path)).toEqual(['/welcome', '/b'])
    expect(router.currentRoute.value.path).toBe('/b')
  })

  it('刷新当前标签走 /redirect 中转', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')
    tag.addCurrentTag()

    tag.refreshTag('/a')
    await flush()
    expect(router.currentRoute.value.path.startsWith('/redirect')).toBe(true)
  })

  it('关闭全部标签并回到首页', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')
    tag.addCurrentTag()

    tag.closeAllTags()
    await flush()
    expect(tag.multiTags.value.map(t => t.path)).toEqual(['/welcome'])
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('固定与排序透传给 store', async () => {
    const { tag, router } = await mountTag()
    await router.push('/a')
    tag.addCurrentTag()
    await router.push('/b')
    tag.addCurrentTag()

    tag.pinTag('/a', true)
    expect(tag.multiTags.value.find(t => t.path === '/a')?.meta.fixedTag).toBe(true)

    tag.moveTag(2, 1)
    expect(tag.multiTags.value.map(t => t.path)).toEqual(['/welcome', '/b', '/a'])
  })

  it('超过上限时淘汰最旧的普通标签，常驻标签与当前页不动', async () => {
    const seed = [
      affixTag,
      ...Array.from({ length: MAX_TAG_COUNT + 1 }, (_, i) => ({
        path: `/old-${i}`,
        name: `Old${i}`,
        meta: { title: `旧页${i}` },
      })),
    ]
    const { tag, router } = await mountTag(seed)
    await router.push('/a')
    tag.addCurrentTag()

    const paths = tag.multiTags.value.map(t => t.path)
    // 超限 2 个（11 + 当前页 - 上限 10），按打开顺序淘汰最旧的两个普通标签
    expect(paths).toContain('/welcome')
    expect(paths).toContain('/a')
    expect(paths).toContain('/old-2')
    expect(paths).not.toContain('/old-0')
    expect(paths).not.toContain('/old-1')
    expect(paths).toHaveLength(MAX_TAG_COUNT + 1)
  })

  it('常驻标签数与上限对外暴露', async () => {
    const { tag } = await mountTag()
    expect(tag.tagLimit).toBe(MAX_TAG_COUNT)
    expect(tag.affixTag.value?.path).toBe('/welcome')
  })
})
