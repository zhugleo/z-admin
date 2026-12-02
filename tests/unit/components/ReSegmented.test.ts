/**
 * ReSegmented 组件测试：选项归一化（简写/对象）/ 选中态与 aria /
 * 点击切换 v-model / 禁用（整体与单项）/ 尺寸与 block / option 插槽。
 */
import { describe, expect, it } from 'vitest'
import ReSegmented from '@/components/ReSegmented'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const OPTIONS = [
  '日',
  '周',
  { label: '月报', value: 'month' },
  { label: '锁定项', value: 'lock', disabled: true },
]

async function mountSegmented(props: Record<string, unknown> = {}) {
  return mountWithPlugins(ReSegmented, { props })
}

describe('ReSegmented 组件', () => {
  it('渲染全部选项：字符串/数字简写归一化为 label', async () => {
    const { wrapper } = await mountSegmented({
      modelValue: 'day',
      options: ['日', 2, { label: '月', value: 'month' }],
    })
    const items = wrapper.findAll('button.re-segmented__item')
    expect(items).toHaveLength(3)
    expect(items[0].text()).toBe('日')
    expect(items[1].text()).toBe('2')
    expect(items[2].text()).toBe('月')
  })

  it('选中态：is-active class 与 aria-checked 同步', async () => {
    const { wrapper } = await mountSegmented({ modelValue: 'month', options: OPTIONS })
    const items = wrapper.findAll('button.re-segmented__item')
    expect(items[2].classes()).toContain('is-active')
    expect(items[2].attributes('aria-checked')).toBe('true')
    expect(items[0].attributes('aria-checked')).toBe('false')
  })

  it('点击未选中项 → update:modelValue + change 携带新值', async () => {
    const { wrapper } = await mountSegmented({ modelValue: 'day', options: OPTIONS })
    await wrapper.findAll('button.re-segmented__item')[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['month'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['month'])
  })

  it('点击当前选中项：不触发任何事件', async () => {
    const { wrapper } = await mountSegmented({ modelValue: '日', options: OPTIONS })
    await wrapper.findAll('button.re-segmented__item')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('整体禁用：按钮带 disabled 属性且点击不触发事件', async () => {
    const { wrapper } = await mountSegmented({
      modelValue: 'day',
      options: OPTIONS,
      disabled: true,
    })
    expect(wrapper.find('.re-segmented').classes()).toContain('re-segmented--disabled')
    const items = wrapper.findAll('button.re-segmented__item')
    expect(items[0].attributes('disabled')).toBeDefined()
    await items[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('单项禁用：按钮禁用且点击不触发事件', async () => {
    const { wrapper } = await mountSegmented({ modelValue: 'day', options: OPTIONS })
    const items = wrapper.findAll('button.re-segmented__item')
    expect(items[3].attributes('disabled')).toBeDefined()
    await items[3].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('size 与 block 影响 class', async () => {
    const small = await mountSegmented({ modelValue: 'day', options: OPTIONS, size: 'small' })
    expect(small.wrapper.find('.re-segmented').classes()).toContain('re-segmented--small')

    const block = await mountSegmented({ modelValue: 'day', options: OPTIONS, block: true })
    expect(block.wrapper.find('.re-segmented').classes()).toContain('re-segmented--block')
  })

  it('option 插槽可自定义选项渲染（含归一化后的 option 对象）', async () => {
    const { wrapper } = await mountWithPlugins(ReSegmented, {
      props: { modelValue: 'a', options: ['a'] },
      slots: {
        option: '<template #option="{ option }"><em>{{ option.label }}!</em></template>',
      },
    })
    expect(wrapper.find('button.re-segmented__item em').text()).toBe('a!')
  })

  it('容器具备 radiogroup 语义（role + 子项 radio）', async () => {
    const { wrapper } = await mountSegmented({ modelValue: 'day', options: OPTIONS })
    expect(wrapper.find('.re-segmented').attributes('role')).toBe('radiogroup')
    expect(wrapper.findAll('[role="radio"]')).toHaveLength(4)
  })
})
