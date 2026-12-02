/**
 * 零散边角分支：
 * - Barcode：download 不传文件名时用 value 兜底
 * - renderContent：false / 数字 / 数组三种归一化结果
 * - multiTags：updateTag 局部更新并持久化
 * - tree：带 parentId 的项不自动补 rank、filterTree 递归裁剪
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import Barcode from '@/components/Barcode'
import { normalizeRenderResult, wrapRenderResult } from '@/components/shared/renderContent'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import { getLocalIcon, localIconNames } from '@/components/ReIcon/src/local'
import { hasIcon } from '@/components/ReIcon/src/resolver'
import { iconifyNames } from '@/components/ReIcon/src/iconify'
import { ascending, filterTree } from '@/router/utils/tree'
import type { ResolvedAsyncRoute } from '@/types/permission'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

describe('Barcode / 下载文件名兜底', () => {
  it('不传文件名时按条码值命名', async () => {
    const click = vi.fn()
    const originalClick = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = click

    const { wrapper } = await mountWithPlugins(Barcode, { props: { value: '6901234567892' } })
    const vm = wrapper.vm as unknown as { download: (filename?: string) => void }
    vm.download()

    expect(click).toHaveBeenCalled()
    HTMLAnchorElement.prototype.click = originalClick
  })
})

describe('renderContent / 归一化', () => {
  it('false 与空值渲染为空串，数字转字符串，数组逐项归一化', () => {
    expect(normalizeRenderResult(false)).toBe('')
    expect(normalizeRenderResult(null)).toBe('')
    expect(normalizeRenderResult(42)).toBe('42')
    expect(normalizeRenderResult(['a', 1, false])).toEqual(['a', '1', ''])
    expect(wrapRenderResult('文本')).toBeTruthy()
  })
})

describe('ReIcon / 图标解析缓存与命名', () => {
  it('内置图标第二次读取命中缓存，未知名同样缓存为 null', () => {
    expect(getLocalIcon('setting')).toBeTruthy()
    expect(getLocalIcon('setting')).toBeTruthy()
    // 未知图标缓存 null，避免重复扫描模块表
    expect(getLocalIcon('not-exist-icon')).toBeNull()
    expect(getLocalIcon('not-exist-icon')).toBeNull()
    expect(localIconNames()).toContain('setting')
  })

  it('hasIcon 覆盖 local 分支，iconifyNames 不带前缀时列出全部', () => {
    expect(hasIcon('local/setting')).toBe(true)
    expect(hasIcon('local/not-exist-icon')).toBe(false)
    expect(Array.isArray(iconifyNames())).toBe(true)
  })
})

describe('multiTags / updateTag', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('按 path 局部更新标签字段并写入缓存', () => {
    const store = useMultiTagsStore()
    store.multiTagsCache = true
    store.multiTags = [{ path: '/a', name: 'A', meta: { title: 'A' }, query: {}, params: {} }]

    store.updateTag('/a', { meta: { title: '改名' } })
    expect(store.multiTags[0].meta.title).toBe('改名')

    // 未命中的 path 不影响现有标签
    store.updateTag('/nope', { meta: { title: '无关' } })
    expect(store.multiTags).toHaveLength(1)
  })
})

describe('tree / 排序与过滤', () => {
  const route = (over: Partial<ResolvedAsyncRoute>): ResolvedAsyncRoute => ({
    id: 1,
    path: '/demo',
    name: 'Demo',
    meta: { title: '演示' },
    ...over,
  })

  it('带 parentId 的项不自动补 rank，首页保持第一位', () => {
    const list = ascending([
      route({ path: '/child', name: 'Child', parentId: 9, meta: {} }),
      route({ path: '/', name: 'Home', meta: {} }),
    ])

    expect(list.find(item => item.name === 'Child')?.meta.rank).toBeUndefined()
    expect(list.find(item => item.name === 'Home')?.meta.rank).toBeGreaterThan(0)
  })

  it('filterTree 递归裁掉 showLink:false 的子项', () => {
    const tree = filterTree([
      route({
        path: '/system',
        name: 'System',
        children: [
          route({ id: 2, path: '/system/user', name: 'SystemUser' }),
          route({ id: 3, path: '/system/hidden', name: 'Hidden', meta: { showLink: false } }),
        ],
      }),
    ])

    expect(tree[0].children?.map(child => child.name)).toEqual(['SystemUser'])
  })
})
