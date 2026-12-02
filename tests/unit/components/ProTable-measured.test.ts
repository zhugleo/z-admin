/**
 * ProTable 查询区宽度测量分支：真实环境由 ResizeObserver 给出容器宽度，
 * jsdom 下用固定宽度替身覆盖，验证折叠数量跟随实测宽度而非窗口宽度。
 */
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProTable from '@/components/ProTable'
import type { PageResult, TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@vueuse/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@vueuse/core')>()
  return {
    ...actual,
    useElementSize: () => ({ width: ref(800), height: ref(0) }),
  }
})

const COLUMNS: TableColumn[] = [{ key: 'name', title: '名称' }]

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('ProTable 查询区 - 实测宽度', () => {
  it('useElementSize 有测量值时按容器宽度决定折叠数量', async () => {
    const request = vi.fn().mockResolvedValue({ list: [], total: 0 } as PageResult)
    const { wrapper } = await mountWithPlugins(ProTable, {
      props: {
        columns: COLUMNS,
        request,
        searchSchema: Array.from({ length: 6 }, (_, index) => ({
          field: `field${index}`,
          label: `字段${index}`,
        })),
        searchConfig: { defaultCollapsed: true },
        immediate: false,
      },
    })
    // 800px 容器：每行 2 项，折叠后隐藏 4 项
    expect(wrapper.text()).toContain('展开（4）')
  })
})
