/**
 * 顶栏全局搜索：Ctrl+K 唤起、候选过滤、命中高亮、键盘上下选择、回车跳转、
 * 遮罩/Esc 关闭与重新打开时的输入框重置。
 */
import { flushPromises } from '@vue/test-utils'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import LaySearch from '@/layout/components/lay-search/index.vue'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: { template: '<div />' } },
  { path: '/dashboard', name: 'Dashboard', component: { template: '<div />' } },
  { path: '/system', name: 'System', component: { template: '<div />' }, children: [] },
  { path: '/system/user', name: 'SystemUser', component: { template: '<div />' } },
  { path: '/system/role', name: 'SystemRole', component: { template: '<div />' } },
  { path: '/system/user-log', name: 'UserLog', component: { template: '<div />' } },
]

/** 9 条可见菜单（无关键词时只展示前 8 条）+ 隐藏/无标题路由 */
const flatteningRoutes = [
  { path: '/dashboard', name: 'Dashboard', meta: { title: '工作台' } },
  { path: '/system/user', name: 'SystemUser', meta: { title: '用户管理' } },
  { path: '/system/role', name: 'SystemRole', meta: { title: '角色管理' } },
  { path: '/system/user-log', name: 'UserLog', meta: { title: '用户日志' } },
  { path: '/menu5', name: 'Menu5', meta: { title: '菜单五' } },
  { path: '/menu6', name: 'Menu6', meta: { title: '菜单六' } },
  { path: '/menu7', name: 'Menu7', meta: { title: '菜单七' } },
  { path: '/menu8', name: 'Menu8', meta: { title: '菜单八' } },
  { path: '/menu9', name: 'Menu9', meta: { title: '菜单九' } },
  { path: '/hidden', name: 'Hidden', meta: { title: '隐藏页', showLink: false } },
  { path: '/no-title', name: 'NoTitle', meta: {} },
]

const inBody = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
  document.body.querySelector<T>(selector)

const results = (): HTMLElement[] =>
  Array.from(document.body.querySelectorAll<HTMLElement>('.lay-search-results > li'))

const titles = (): string[] =>
  Array.from(document.body.querySelectorAll('.lay-search-item__title')).map(
    el => el.textContent?.trim() ?? '',
  )

const input = (): HTMLInputElement => {
  const el = inBody<HTMLInputElement>('.lay-search-input')
  if (!el) throw new Error('搜索输入框未渲染')
  return el
}

async function typeKeyword(value: string): Promise<void> {
  const el = input()
  el.value = value
  el.dispatchEvent(new Event('input'))
  await nextTick()
}

async function mountSearch() {
  const { wrapper, router } = await mountWithPlugins(LaySearch, {
    routes,
    initialState: { permission: { flatteningRoutes } },
  })
  await router.isReady()
  rootWrapper = wrapper
  return { wrapper, router }
}

/** 入口按钮在组件根节点（未 attachTo body），面板内容由 Teleport 落到 body */
let rootWrapper: Awaited<ReturnType<typeof mountSearch>>['wrapper']

async function openSearch(): Promise<void> {
  await rootWrapper.find('.lay-search-trigger').trigger('click')
  await nextTick()
}

beforeAll(() => {
  // jsdom 未实现 scrollIntoView，键盘切换选中项时组件会调用
  Element.prototype.scrollIntoView = vi.fn()
})

beforeEach(() => {
  document.body.querySelectorAll('.lay-search-mask').forEach(el => el.remove())
})

describe('layout / 顶栏全局搜索', () => {
  it('点击入口打开面板，无关键词时展示前 8 条候选且不带高亮', async () => {
    const { wrapper } = await mountSearch()
    expect(wrapper.find('.lay-search-trigger').attributes('title')).toBe('搜索菜单 (Ctrl+K)')

    await openSearch()
    expect(inBody('.lay-search-mask')).not.toBeNull()
    expect(results()).toHaveLength(8)
    expect(titles()).toEqual([
      '工作台',
      '用户管理',
      '角色管理',
      '用户日志',
      '菜单五',
      '菜单六',
      '菜单七',
      '菜单八',
    ])
    expect(document.body.querySelector('.lay-search-hit')).toBeNull()
    // 隐藏菜单与无标题路由不进入候选
    expect(titles()).not.toContain('隐藏页')
    // 首项默认激活
    expect(results()[0].classList.contains('is-active')).toBe(true)
    expect(inBody('.lay-search-footer')?.textContent).toContain('Enter 跳转')
  })

  it('输入关键词过滤结果并高亮命中片段', async () => {
    await mountSearch()
    await openSearch()
    await typeKeyword('用户')

    expect(titles()).toEqual(['用户管理', '用户日志'])
    const marks = Array.from(document.body.querySelectorAll('.lay-search-hit')).map(
      el => el.textContent,
    )
    expect(marks).toEqual(['用户', '用户'])
    // 未命中的部分仍以普通文本展示
    expect(results()[0].textContent).toContain('管理')
    expect(results()[0].querySelector('.lay-search-item__path')?.textContent).toBe('/system/user')
  })

  it('命中片段位于标题中部时保留前后普通文本', async () => {
    await mountSearch()
    await openSearch()
    await typeKeyword('管理')

    const first = results()[0]
    expect(first.querySelector('.lay-search-hit')?.textContent).toBe('管理')
    expect(first.querySelector('.lay-search-item__title')?.textContent).toBe('用户管理')
  })

  it('关键词无命中时展示空态，回车与方向键不报错也不跳转', async () => {
    const { router } = await mountSearch()
    await openSearch()
    await typeKeyword('不存在的菜单')

    expect(results()).toHaveLength(1)
    expect(inBody('.lay-search-empty')?.textContent?.trim()).toBe('无匹配结果')

    const el = input()
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('方向键在候选间循环移动选中项', async () => {
    await mountSearch()
    await openSearch()
    const el = input()

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(results()[1].classList.contains('is-active')).toBe(true)

    // 从第 2 项再往上回绕到末项（8 条候选）
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    await nextTick()
    expect(results()[7].classList.contains('is-active')).toBe(true)

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(results()[0].classList.contains('is-active')).toBe(true)
  })

  it('鼠标悬停切换选中项，回车跳转激活项并关闭面板', async () => {
    const { router } = await mountSearch()
    await openSearch()

    results()[2].dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(results()[2].classList.contains('is-active')).toBe(true)

    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/system/role')
    expect(inBody('.lay-search-mask')).toBeNull()
  })

  it('点击结果项直接跳转并关闭面板', async () => {
    const { router } = await mountSearch()
    await openSearch()

    results()[1].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/system/user')
    expect(inBody('.lay-search-mask')).toBeNull()
  })

  it('Ctrl+K / Meta+K 切换面板，Esc 与遮罩点击关闭', async () => {
    await mountSearch()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await nextTick()
    expect(inBody('.lay-search-mask')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'K', metaKey: true }))
    await nextTick()
    expect(inBody('.lay-search-mask')).toBeNull()

    // 打开后点遮罩关闭，点弹窗内部不关闭
    await openSearch()
    inBody('.lay-search-modal')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(inBody('.lay-search-mask')).not.toBeNull()

    inBody('.lay-search-mask')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(inBody('.lay-search-mask')).toBeNull()

    await openSearch()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(inBody('.lay-search-mask')).toBeNull()
  })

  it('重新打开时清空关键词并聚焦输入框', async () => {
    await mountSearch()
    await openSearch()
    await typeKeyword('用户')
    await flushPromises()
    expect(document.activeElement).toBe(input())

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    await openSearch()
    await flushPromises()

    expect(input().value).toBe('')
    expect(titles()).toHaveLength(8)
    expect(document.activeElement).toBe(input())
  })

  it('卸载后移除全局键盘监听', async () => {
    const { wrapper } = await mountSearch()
    wrapper.unmount()
    expect(() =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })),
    ).not.toThrow()
    expect(inBody('.lay-search-mask')).toBeNull()
  })
})
