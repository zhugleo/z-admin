/**
 * 顶栏标签栏：渲染、点击切换、关闭、右键菜单、标签管理面板、拖拽排序、
 * 以及视口/键盘/文档点击等全局事件的收起行为。
 * 菜单与面板走 Teleport 到 body，断言统一从 document.body 查询。
 */
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import LayTag from '@/layout/components/lay-tag/index.vue'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import type { MultiTag } from '@/types/store'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: { template: '<div />' },
    meta: { title: '首页', affix: true },
  },
  { path: '/a', name: 'A', component: { template: '<div />' }, meta: { title: '页面A' } },
  { path: '/b', name: 'B', component: { template: '<div />' }, meta: { title: '页面B' } },
  {
    path: '/fixed',
    name: 'Fixed',
    component: { template: '<div />' },
    meta: { title: '固定页', fixedTag: true },
  },
  { path: '/redirect/:path(.*)', name: 'Redirect', component: { template: '<div />' } },
]

const homeTag: MultiTag = { path: '/', name: 'Home', meta: { title: '首页', affix: true } }
const tagA: MultiTag = { path: '/a', name: 'A', meta: { title: '页面A' } }
const tagB: MultiTag = { path: '/b', name: 'B', meta: { title: '页面B' } }
const fixedTag: MultiTag = {
  path: '/fixed',
  name: 'Fixed',
  meta: { title: '固定页', fixedTag: true },
}

/** 菜单/面板查询统一走 body（Teleport 出口） */
const inBody = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
  document.body.querySelector<T>(selector)

/** 标签栏本体未 attachTo body，直接从组件根节点查询 */
let rootEl: HTMLElement

const listTitles = (): string[] =>
  Array.from(rootEl.querySelectorAll('.lay-tag__title')).map(el => el.textContent?.trim() ?? '')

const tagEl = (title: string): HTMLElement => {
  const found = Array.from(rootEl.querySelectorAll<HTMLElement>('.lay-tag')).find(
    el => el.querySelector('.lay-tag__title')?.textContent?.trim() === title,
  )
  if (!found) throw new Error(`未找到标签：${title}`)
  return found
}

const menuItem = (label: string): HTMLButtonElement => {
  const found = Array.from(
    document.body.querySelectorAll<HTMLButtonElement>('.lay-tag-menu__item'),
  ).find(el => el.textContent?.trim() === label)
  if (!found) throw new Error(`未找到菜单项：${label}`)
  return found
}

async function mountTags(seed: MultiTag[] = [homeTag, tagA, tagB, fixedTag], hideTabs = false) {
  const { wrapper, router, pinia } = await mountWithPlugins(LayTag, {
    routes,
    stubActions: false,
    initialState: {
      multiTags: { multiTags: seed },
      settings: { hideTabs },
    },
  })
  await router.isReady()
  // 初始 watch 会为 START_LOCATION 补一条标签；等一拍让渲染稳定
  await nextTick()
  rootEl = wrapper.element as HTMLElement
  return { wrapper, router, pinia, store: useMultiTagsStore(pinia) }
}

/** 打开某标签的右键菜单 */
async function openMenu(title: string, position = { clientX: 100, clientY: 100 }): Promise<void> {
  tagEl(title).dispatchEvent(
    new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...position }),
  )
  await nextTick()
}

beforeEach(() => {
  localStorage.clear()
})

describe('layout / 顶栏标签栏', () => {
  it('按 store 顺序渲染标签，激活标签高亮，常驻/固定标签没有关闭按钮', async () => {
    const { wrapper } = await mountTags()
    expect(wrapper.find('.lay-tags').exists()).toBe(true)
    expect(listTitles()).toEqual(['首页', '页面A', '页面B', '固定页'])

    const home = tagEl('首页')
    expect(home.classList.contains('is-active')).toBe(true)
    expect(home.classList.contains('is-affix')).toBe(true)
    expect(home.getAttribute('draggable')).toBe('false')
    // 常驻标签即使渲染了关闭入口，数据层也会拒绝关闭
    home.querySelector<HTMLButtonElement>('.lay-tag__close')?.click()
    await nextTick()
    expect(listTitles()).toEqual(['首页', '页面A', '页面B', '固定页'])

    const fixed = tagEl('固定页')
    expect(fixed.classList.contains('is-fixed')).toBe(true)
    expect(fixed.querySelector('.lay-tag__pin')).not.toBeNull()
    expect(fixed.querySelector('.lay-tag__close')).toBeNull()

    const normal = tagEl('页面A')
    expect(normal.getAttribute('draggable')).toBe('true')
    expect(normal.querySelector('.lay-tag__close')).not.toBeNull()
  })

  it('点击普通标签切换路由，点击当前标签不重复导航', async () => {
    const { router } = await mountTags()
    tagEl('页面B').click()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/b')

    // 再次点击当前标签：路径不变，不产生新的导航错误
    tagEl('页面B').click()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/b')
  })

  it('关闭非当前标签只移除自己，不跳转', async () => {
    const { router, store } = await mountTags()
    const closeBtn = tagEl('页面A').querySelector<HTMLButtonElement>('.lay-tag__close')
    closeBtn?.click()
    await nextTick()

    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/b', '/fixed'])
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('关闭当前标签后跳到相邻标签', async () => {
    const { router, store } = await mountTags()
    await router.push('/b')
    await flushPromises()

    tagEl('页面B').querySelector<HTMLButtonElement>('.lay-tag__close')?.click()
    await flushPromises()

    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/a', '/fixed'])
    expect(router.currentRoute.value.path).toBe('/fixed')
  })

  it('hideTabs 开启时不渲染标签栏', async () => {
    const { wrapper } = await mountTags([homeTag], true)
    expect(wrapper.find('.lay-tags').exists()).toBe(false)
  })

  it('右键菜单钳制在视口内，并按标签类型给出不同菜单项', async () => {
    await mountTags()
    await openMenu('页面A', { clientX: 120, clientY: 80 })
    // 视口内正常落点不做钳制
    expect(inBody('.lay-tag-menu')?.style.left).toBe('120px')
    expect(inBody('.lay-tag-menu')?.style.top).toBe('80px')

    await openMenu('页面A', { clientX: 99999, clientY: 99999 })

    const menu = inBody('.lay-tag-menu')
    expect(menu).not.toBeNull()
    expect(menu?.style.left).toBe(`${window.innerWidth - 140 - 8}px`)
    expect(menu?.style.top).toBe(`${window.innerHeight - 190 - 8}px`)
    expect(
      Array.from(document.body.querySelectorAll('.lay-tag-menu__item')).map(el =>
        el.textContent?.trim(),
      ),
    ).toEqual(['刷新', '固定标签', '关闭标签', '关闭其他', '关闭全部'])

    // 常驻标签没有「固定/关闭标签」入口
    await openMenu('首页')
    expect(menuItem('刷新')).toBeTruthy()
    expect(() => menuItem('固定标签')).toThrow()
    expect(() => menuItem('关闭标签')).toThrow()
  })

  it('菜单「刷新」对当前标签走 /redirect 中转并收起菜单', async () => {
    const { router } = await mountTags()
    await router.push('/a')
    await flushPromises()

    await openMenu('页面A')
    menuItem('刷新').click()
    await flushPromises()

    expect(router.currentRoute.value.path.startsWith('/redirect')).toBe(true)
    expect(inBody('.lay-tag-menu')).toBeNull()
  })

  it('菜单「固定/取消固定」更新标签固定态', async () => {
    const { store } = await mountTags()
    await openMenu('页面A')
    menuItem('固定标签').click()
    await nextTick()
    expect(store.multiTags.find(tag => tag.path === '/a')?.meta.fixedTag).toBe(true)
    expect(inBody('.lay-tag-menu')).toBeNull()

    await openMenu('固定页')
    menuItem('取消固定').click()
    await nextTick()
    expect(store.multiTags.find(tag => tag.path === '/fixed')?.meta.fixedTag).toBe(false)
  })

  it('菜单「关闭标签」对固定标签无效，对普通标签生效', async () => {
    const { store } = await mountTags()
    await openMenu('固定页')
    const closeItem = menuItem('关闭标签')
    expect(closeItem.disabled).toBe(true)
    closeItem.click()
    await nextTick()
    expect(store.multiTags.some(tag => tag.path === '/fixed')).toBe(true)

    await openMenu('页面A')
    menuItem('关闭标签').click()
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/b', '/fixed'])
  })

  it('菜单「关闭其他」保留常驻与固定标签', async () => {
    const { router, store } = await mountTags()
    await router.push('/a')
    await flushPromises()

    await openMenu('页面B')
    menuItem('关闭其他').click()
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/b', '/fixed'])
  })

  it('菜单「关闭全部」只留常驻与固定标签并回首页', async () => {
    const { router, store } = await mountTags()
    await router.push('/a')
    await flushPromises()

    await openMenu('页面A')
    menuItem('关闭全部').click()
    await flushPromises()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/fixed'])
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('标签管理面板：展示数量与全部标签，点击行切换路由并收起', async () => {
    const { wrapper, router } = await mountTags()
    await wrapper.find('button[title="标签管理"]').trigger('click')
    await nextTick()

    const panel = inBody('.lay-tag-panel')
    expect(panel).not.toBeNull()
    expect(inBody('.lay-tag-panel__count')?.textContent?.trim()).toBe('3 / 10')
    expect(document.body.querySelectorAll('.lay-tag-panel__row')).toHaveLength(4)

    const rows = Array.from(document.body.querySelectorAll<HTMLElement>('.lay-tag-panel__row'))
    // 常驻标签没有关闭入口
    expect(rows[0].querySelector('.lay-tag-panel__close')).toBeNull()
    expect(rows[1].querySelector('.lay-tag-panel__close')).not.toBeNull()

    rows[1].querySelector<HTMLButtonElement>('.lay-tag-panel__item')?.click()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/a')
    expect(inBody('.lay-tag-panel')).toBeNull()
  })

  it('标签管理面板：二次点击收起，行内关闭按钮移除对应标签', async () => {
    const { wrapper, store } = await mountTags()
    const trigger = wrapper.find('button[title="标签管理"]')
    await trigger.trigger('click')
    await nextTick()
    await trigger.trigger('click')
    await nextTick()
    expect(inBody('.lay-tag-panel')).toBeNull()

    await trigger.trigger('click')
    await nextTick()
    document.body
      .querySelector<HTMLButtonElement>('.lay-tag-panel__row .lay-tag-panel__close')
      ?.click()
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/b', '/fixed'])
  })

  it('面板按触发按钮右对齐展开并落在标签栏下沿', async () => {
    const { wrapper } = await mountTags()
    const trigger = wrapper.find('button[title="标签管理"]')
    const button = trigger.element as HTMLButtonElement
    const bar = button.closest('.lay-tags') as HTMLElement
    button.getBoundingClientRect = () => ({ right: 900, bottom: 44 }) as DOMRect
    bar.getBoundingClientRect = () => ({ bottom: 44 }) as DOMRect

    await trigger.trigger('click')
    await nextTick()

    const panel = inBody('.lay-tag-panel')
    expect(panel?.style.left).toBe(`${900 - 244}px`)
    expect(panel?.style.top).toBe('50px')
  })

  it('面板靠近视口左侧时左边界不小于 8px', async () => {
    const { wrapper } = await mountTags()
    const button = wrapper.find('button[title="标签管理"]').element as HTMLButtonElement
    button.getBoundingClientRect = () => ({ right: 100, bottom: 44 }) as DOMRect

    await wrapper.find('button[title="标签管理"]').trigger('click')
    await nextTick()
    expect(inBody('.lay-tag-panel')?.style.left).toBe('8px')
  })

  it('点击文档空白处、按 Esc、视口 resize 都会收起浮层', async () => {
    const { wrapper } = await mountTags()
    await wrapper.find('button[title="标签管理"]').trigger('click')
    await nextTick()
    document.body.click()
    await nextTick()
    expect(inBody('.lay-tag-panel')).toBeNull()

    await openMenu('页面A')
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(inBody('.lay-tag-menu')).toBeNull()

    await openMenu('页面A')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(inBody('.lay-tag-menu')).toBeNull()

    await wrapper.find('button[title="标签管理"]').trigger('click')
    await nextTick()
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(inBody('.lay-tag-panel')).toBeNull()
  })

  it('点击菜单项执行后菜单收起（菜单内部点击不穿透文档监听）', async () => {
    await mountTags()
    await openMenu('页面A')
    menuItem('关闭其他').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    // 菜单项处理完自己地关闭，不被文档监听打断两次
    expect(inBody('.lay-tag-menu')).toBeNull()
  })

  it('拖拽排序：dragstart + dragover + drop 重排普通标签', async () => {
    const { store } = await mountTags([homeTag, tagA, tagB])
    const transfer = {
      effectAllowed: 'none',
      setData: (format: string, value: string) => {
        transfer.payload = `${format}:${value}`
      },
      payload: '',
    }

    const start = new Event('dragstart', { bubbles: true })
    Object.defineProperty(start, 'dataTransfer', { value: transfer })
    tagEl('页面A').dispatchEvent(start)
    await nextTick()
    expect(transfer.payload).toBe('text/plain:1')
    expect(transfer.effectAllowed).toBe('move')

    tagEl('页面B').dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(tagEl('页面B').classList.contains('is-dragover')).toBe(true)

    tagEl('页面B').dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/b', '/a'])
    expect(listTitles()).toEqual(['首页', '页面B', '页面A'])
    expect(tagEl('页面B').classList.contains('is-dragover')).toBe(false)
  })

  it('拖拽常驻标签不生效，dragend 清理悬浮态', async () => {
    const { store } = await mountTags([homeTag, tagA, tagB])
    tagEl('首页').dispatchEvent(new Event('dragstart', { bubbles: true }))
    tagEl('页面B').dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    await nextTick()
    // 常驻标签拖不起来，悬浮目标不进入高亮态
    expect(tagEl('页面B').classList.contains('is-dragover')).toBe(false)

    tagEl('页面B').dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/a', '/b'])

    tagEl('页面A').dispatchEvent(new Event('dragstart', { bubbles: true }))
    tagEl('页面B').dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    tagEl('页面B').dispatchEvent(new Event('dragend', { bubbles: true }))
    await nextTick()
    expect(tagEl('页面B').classList.contains('is-dragover')).toBe(false)

    // 无 dataTransfer 的合成事件也能进入拖拽态（jsdom 未实现 DragEvent 数据载体）
    tagEl('页面A').dispatchEvent(new Event('dragstart', { bubbles: true }))
    tagEl('页面B').dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(tagEl('页面B').classList.contains('is-dragover')).toBe(true)
    tagEl('页面B').dispatchEvent(new Event('dragend', { bubbles: true }))
  })

  it('拖到固定标签上不重排', async () => {
    const { store } = await mountTags([homeTag, tagA, fixedTag])
    tagEl('页面A').dispatchEvent(new Event('dragstart', { bubbles: true }))
    tagEl('固定页').dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(store.multiTags.map(tag => tag.path)).toEqual(['/', '/a', '/fixed'])
  })

  it('激活标签超出可视区时自动滚动（右溢出与左溢出两条路径）', async () => {
    const { wrapper, router } = await mountTags([homeTag, tagA, tagB])
    const list = wrapper.find('.lay-tags__list').element as HTMLElement
    Object.defineProperty(list, 'clientWidth', { configurable: true, value: 100 })
    list.scrollLeft = 0

    const activeA = tagEl('页面A')
    Object.defineProperty(activeA, 'offsetLeft', { configurable: true, value: 200 })
    Object.defineProperty(activeA, 'offsetWidth', { configurable: true, value: 60 })

    await router.push('/a')
    await flushPromises()
    expect(list.scrollLeft).toBe(168)

    // 切到靠左的标签：当前滚动位置已经超过它，回滚到它左侧
    list.scrollLeft = 300
    const activeHome = tagEl('首页')
    Object.defineProperty(activeHome, 'offsetLeft', { configurable: true, value: 100 })
    Object.defineProperty(activeHome, 'offsetWidth', { configurable: true, value: 40 })
    await router.push('/')
    await flushPromises()
    expect(list.scrollLeft).toBe(92)
  })

  it('右侧刷新按钮刷新当前标签', async () => {
    const { wrapper, router } = await mountTags()
    await router.push('/a')
    await flushPromises()

    await wrapper.find('button[title="刷新当前标签"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path.startsWith('/redirect')).toBe(true)
  })

  it('卸载后移除全局监听，不再响应 Esc / resize', async () => {
    const { wrapper } = await mountTags()
    await openMenu('页面A')
    wrapper.unmount()
    // 组件已卸载，菜单随 Teleport 一起移除；后续全局事件不应抛错
    expect(inBody('.lay-tag-menu')).toBeNull()
    expect(() =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
    ).not.toThrow()
    expect(() => window.dispatchEvent(new Event('resize'))).not.toThrow()
  })
})
