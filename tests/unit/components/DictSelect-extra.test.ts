/**
 * DictSelect 补充分支：无 fetcher 时走全局 dictLoader、reload 的两条路径、
 * dictCode 变化清空远程结果、localOptions 下不触发加载。
 */
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { Select } from 'view-ui-plus'
import DictSelect from '@/components/DictSelect'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const loader = vi.hoisted(() => ({
  loadDictItems: vi.fn(),
  getDictItems: vi.fn((): Array<{ value: unknown; label: string }> => []),
  matchDictLabel: vi.fn(),
  isDictPending: vi.fn(),
}))

vi.mock('@/components/shared/dictLoader', () => loader)

const DICT_ITEMS = [
  { value: 1, label: '启用' },
  { value: 0, label: '禁用' },
]

async function mountDictSelect(props: Record<string, unknown> = {}) {
  return mountWithPlugins(DictSelect, { props })
}

describe('DictSelect / 全局字典加载', () => {
  it('dictCode 且无 fetcher：挂载即调用 loadDictItems，并读取 getDictItems', async () => {
    loader.getDictItems.mockReturnValue(DICT_ITEMS)
    const { wrapper } = await mountDictSelect({ dictCode: 'sys_status' })
    await nextTick()

    expect(loader.loadDictItems).toHaveBeenCalledWith('sys_status')
    expect(loader.getDictItems).toHaveBeenCalledWith('sys_status')
    expect((wrapper.vm as unknown as { options: unknown }).options).toEqual(DICT_ITEMS)
  })

  it('reload 无 fetcher：重新触发全局加载', async () => {
    loader.loadDictItems.mockClear()
    const { wrapper } = await mountDictSelect({ dictCode: 'sys_again' })
    await nextTick()
    expect(loader.loadDictItems).toHaveBeenCalledTimes(1)

    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    expect(loader.loadDictItems).toHaveBeenCalledTimes(2)
  })

  it('reload 无 dictCode：直接返回，不触发任何加载', async () => {
    loader.loadDictItems.mockClear()
    const { wrapper } = await mountDictSelect({})
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    expect(loader.loadDictItems).not.toHaveBeenCalled()
  })

  it('localOptions + dictCode：不触发全局加载', async () => {
    loader.loadDictItems.mockClear()
    await mountDictSelect({ dictCode: 'sys_local', localOptions: DICT_ITEMS })
    await nextTick()
    expect(loader.loadDictItems).not.toHaveBeenCalled()
  })
})

describe('DictSelect / dictCode 切换', () => {
  it('切换 dictCode 清空远程搜索结果', async () => {
    const remoteMethod = vi.fn().mockResolvedValue([{ value: 'u1', label: '用户1' }])
    const { wrapper } = await mountDictSelect({ remoteMethod })
    const select = wrapper.findComponent(Select)

    await (select.props('remoteMethod') as (q: string) => Promise<unknown>)('用户')
    await vi.waitFor(() =>
      expect((wrapper.vm as unknown as { options: unknown }).options).toEqual([
        { value: 'u1', label: '用户1' },
      ]),
    )

    await wrapper.setProps({ dictCode: 'sys_other' })
    await nextTick()
    expect((wrapper.vm as unknown as { options: unknown }).options).toEqual([])
  })
})
