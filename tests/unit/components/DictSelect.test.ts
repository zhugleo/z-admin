/**
 * DictSelect 组件测试：props 契约 / v-model 双向 / localOptions 优先级 /
 * 远程搜索 / 禁用态 / expose API。
 *
 * 网络隔离：字典加载一律经 fetcher 注入或 localOptions，不触达 data 层 axios。
 */
import { nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { Select } from 'view-ui-plus'
import DictSelect from '@/components/DictSelect'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const LOCAL_ITEMS = [
  { value: 1, label: '启用' },
  { value: 0, label: '禁用' },
  { value: 2, label: '待定', disabled: true },
]

async function mountDictSelect(props: Record<string, unknown> = {}) {
  return mountWithPlugins(DictSelect, { props })
}

describe('DictSelect 组件', () => {
  it('默认渲染 Select，placeholder 默认"请选择"', async () => {
    const { wrapper } = await mountDictSelect({ localOptions: LOCAL_ITEMS })
    const select = wrapper.findComponent(Select)
    expect(select.exists()).toBe(true)
    expect(select.props('placeholder')).toBe('请选择')
  })

  it('placeholder / clearable / filterable / multiple 透传', async () => {
    const { wrapper } = await mountDictSelect({
      localOptions: LOCAL_ITEMS,
      placeholder: '请选择状态',
      clearable: false,
      filterable: false,
      multiple: true,
    })
    const select = wrapper.findComponent(Select)
    expect(select.props('placeholder')).toBe('请选择状态')
    expect(select.props('clearable')).toBe(false)
    expect(select.props('filterable')).toBe(false)
    expect(select.props('multiple')).toBe(true)
  })

  it('禁用态：disabled 透传给 Select', async () => {
    const { wrapper } = await mountDictSelect({ localOptions: LOCAL_ITEMS, disabled: true })
    const select = wrapper.findComponent(Select)
    expect(select.props('disabled')).toBe(true)
    expect(select.classes()).toContain('ivu-select-disabled')
  })

  it('localOptions 优先：配置后不触发 fetcher', async () => {
    const fetcher = vi.fn()
    await mountDictSelect({ dictCode: 'sys_test', localOptions: LOCAL_ITEMS, fetcher })
    await nextTick()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('options 计算值等于 localOptions（expose 契约）', async () => {
    const { wrapper } = await mountDictSelect({ localOptions: LOCAL_ITEMS })
    expect((wrapper.vm as unknown as { options: unknown }).options).toEqual(LOCAL_ITEMS)
  })

  it('on-change → emit update:modelValue 与 change', async () => {
    const { wrapper } = await mountDictSelect({ localOptions: LOCAL_ITEMS })
    wrapper.findComponent(Select).vm.$emit('on-change', 1)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1])
    expect(wrapper.emitted('change')?.[0]).toEqual([1])
  })

  it('dictCode + fetcher：挂载即触发一次加载（幂等注入）', async () => {
    const fetcher = vi.fn().mockResolvedValue(LOCAL_ITEMS)
    await mountDictSelect({ dictCode: 'sys_test', fetcher })
    await nextTick()
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher).toHaveBeenCalledWith('sys_test')
  })

  it('dictCode 变化：重新触发 fetcher', async () => {
    const fetcher = vi.fn().mockResolvedValue([])
    const { wrapper } = await mountDictSelect({ dictCode: 'sys_a', fetcher })
    await nextTick()
    await wrapper.setProps({ dictCode: 'sys_b' })
    await nextTick()
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher).toHaveBeenLastCalledWith('sys_b')
  })

  it('remote 模式：remote-method 触发 remoteMethod，结果进入 options', async () => {
    const remoteMethod = vi.fn().mockResolvedValue([{ value: 'u1', label: '用户1' }])
    const { wrapper } = await mountDictSelect({ remoteMethod })
    const select = wrapper.findComponent(Select)
    // view-ui-plus Select 的 remote 是计算属性（remoteMethod 为函数即启用）
    expect(typeof select.props('remoteMethod')).toBe('function')

    ;(select.props('remoteMethod') as (q: string) => Promise<unknown>)('用户')
    await vi.waitFor(() => expect(remoteMethod).toHaveBeenCalledWith('用户'))
    await nextTick()
    expect((wrapper.vm as unknown as { options: unknown }).options).toEqual([
      { value: 'u1', label: '用户1' },
    ])
    // 搜索结束 loading 复位（复位渲染比 options 同步晚一拍）
    await vi.waitFor(() => expect(select.props('loading')).toBe(false))
  })

  it('reload（expose）：fetcher 模式下重新拉取', async () => {
    const fetcher = vi.fn().mockResolvedValue(LOCAL_ITEMS)
    const { wrapper } = await mountDictSelect({ dictCode: 'sys_test', fetcher })
    await nextTick()
    await (wrapper.vm as unknown as { reload: () => Promise<void> }).reload()
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('无 dictCode 且无 localOptions：不发起任何加载', async () => {
    const fetcher = vi.fn()
    const { wrapper } = await mountDictSelect({ fetcher })
    await nextTick()
    expect(fetcher).not.toHaveBeenCalled()
    expect((wrapper.vm as unknown as { options: unknown }).options).toEqual([])
  })
})
