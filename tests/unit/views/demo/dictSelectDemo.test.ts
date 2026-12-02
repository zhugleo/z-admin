/**
 * DictSelect 演示页测试：dictCode 自动取字典（sys_yes_no / sys_normal_disable）、
 * 本地静态选项与禁用项、多选、远程搜索、v-model 变更与 reload 分支。
 */
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DictSelect } from '@/components'
import { Select } from 'view-ui-plus'
import DictSelectDemo from '@/views/demo/dict-select-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

type Wrapper = Awaited<ReturnType<typeof mountWithPlugins>>['wrapper']
type DictSelectVm = {
  options: Array<{ label: string; disabled?: boolean }>
  reload: () => Promise<void>
}

function selectsOf(wrapper: Wrapper) {
  return wrapper.findAllComponents(DictSelect)
}

function vmOf(wrapper: Wrapper, index: number): DictSelectVm {
  return selectsOf(wrapper)[index].vm as unknown as DictSelectVm
}

describe('demo · DictSelect 示例页', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('dictCode 自动加载字典并渲染选项', async () => {
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    await vi.waitFor(
      () => {
        expect(vmOf(wrapper, 0).options.map(item => item.label)).toEqual(['是', '否'])
        expect(vmOf(wrapper, 1).options.map(item => item.label)).toEqual(['正常', '停用'])
      },
      { timeout: 3000 },
    )
  })

  it('本地静态选项：包含 3 项，其中第二项禁用', async () => {
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    expect(vmOf(wrapper, 2).options).toEqual([
      { value: 1, label: '本地选项一' },
      { value: 2, label: '本地选项二', disabled: true },
      { value: 3, label: '本地选项三' },
    ])
  })

  it('选择变更：四个示例的 v-model 均能回写并透传给内部 Select', async () => {
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    const values: unknown[] = ['Y', ['0', '1'], 1, 'remote_1']
    values.forEach((value, index) => {
      selectsOf(wrapper)[index].findComponent(Select).vm.$emit('on-change', value)
    })
    await Promise.resolve()

    expect(selectsOf(wrapper)[0].props('modelValue')).toBe('Y')
    expect(selectsOf(wrapper)[1].props('modelValue')).toEqual(['0', '1'])
    expect(selectsOf(wrapper)[2].props('modelValue')).toBe(1)
    expect(selectsOf(wrapper)[3].props('modelValue')).toBe('remote_1')
    expect(selectsOf(wrapper)[0].findComponent(Select).props('modelValue')).toBe('Y')
  })

  it('多选控件开启 multiple', async () => {
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    expect(selectsOf(wrapper)[1].props('multiple')).toBe(true)
    expect(selectsOf(wrapper)[1].findComponent(Select).props('multiple')).toBe(true)
  })

  it('远程搜索：返回过滤后的字典项并重建选项', async () => {
    vi.useFakeTimers()
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    const remote = selectsOf(wrapper)[3]
    const inner = remote.findComponent(Select)
    const remoteMethod = inner.props('remoteMethod') as (keyword: string) => Promise<unknown[]>

    const pending = remoteMethod('1')
    await nextTick()
    expect(inner.props('loading')).toBe(true)

    await vi.advanceTimersByTimeAsync(400)
    const result = await pending

    // 标签含「1」的字典项共 11 条（1、10-19）
    expect(result).toHaveLength(11)
    expect(vmOf(wrapper, 3).options).toHaveLength(11)
    expect(remote.props('placeholder')).toBe('输入关键字搜索')
  })

  it('reload：有 dictCode 重新加载，无 dictCode 直接返回', async () => {
    const { wrapper } = await mountWithPlugins(DictSelectDemo)

    await expect(vmOf(wrapper, 2).reload()).resolves.toBeUndefined()
    await expect(vmOf(wrapper, 0).reload()).resolves.toBeUndefined()
    await vi.waitFor(
      () => expect(vmOf(wrapper, 0).options.map(item => item.label)).toEqual(['是', '否']),
      { timeout: 3000 },
    )
  })
})
