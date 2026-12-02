/**
 * ReText 组件测试：默认渲染与插槽 / tag / 语义色 / size / 截断 /
 * bold / italic / mark / click 事件。
 */
import { describe, expect, it } from 'vitest'
import ReText from '@/components/ReText'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

async function mountReText(props: Record<string, unknown> = {}) {
  return mountWithPlugins(ReText, { props })
}

describe('ReText 组件', () => {
  it('默认渲染 span.re-text，展示 text prop', async () => {
    const { wrapper } = await mountReText({ text: '普通文本' })
    const el = wrapper.find('span.re-text')
    expect(el.exists()).toBe(true)
    expect(el.text()).toBe('普通文本')
  })

  it('默认插槽优先于 text prop', async () => {
    const SlotContent = { template: '<b>插槽内容</b>' }
    const { wrapper } = await mountWithPlugins(ReText, {
      props: { text: '不会显示' },
      slots: { default: SlotContent },
    })
    expect(wrapper.find('span.re-text').text()).toBe('插槽内容')
  })

  it('tag prop 决定渲染标签名', async () => {
    const { wrapper } = await mountReText({ text: '段落', tag: 'p' })
    expect(wrapper.find('p.re-text').exists()).toBe(true)
    expect(wrapper.find('span.re-text').exists()).toBe(false)
  })

  it('type 语义色映射令牌变量；default 不输出颜色', async () => {
    const def = await mountReText({ text: '默认' })
    expect(def.wrapper.find('span.re-text').attributes('style') ?? '').not.toContain('color')

    const danger = await mountReText({ text: '危险', type: 'danger' })
    expect(danger.wrapper.find('span.re-text').attributes('style')).toContain(
      'color: var(--admin-color-danger',
    )
  })

  it('size 数字转 px，字符串原样透传', async () => {
    const num = await mountReText({ text: '数字字号', size: 18 })
    expect(num.wrapper.find('span.re-text').attributes('style')).toContain('font-size: 18px')

    const str = await mountReText({ text: '字符串字号', size: '1.2em' })
    expect(str.wrapper.find('span.re-text').attributes('style')).toContain('font-size: 1.2em')
  })

  it('truncated=true 单行省略样式', async () => {
    const { wrapper } = await mountReText({ text: '超长文本', truncated: true })
    const style = wrapper.find('span.re-text').attributes('style') ?? ''
    expect(style).toContain('overflow: hidden')
    expect(style).toContain('text-overflow: ellipsis')
    expect(style).toContain('white-space: nowrap')
  })

  it('truncated 为数字时启用 line-clamp 多行截断', async () => {
    const { wrapper } = await mountReText({ text: '多行文本', truncated: 3 })
    const style = wrapper.find('span.re-text').attributes('style') ?? ''
    // 注：jsdom 样式序列化会丢弃 -webkit-box-orient，仅断言 line-clamp 相关属性
    expect(style).toContain('display: -webkit-box')
    expect(style).toContain('-webkit-line-clamp: 3')
  })

  it('bold / italic 输出对应字重与斜体样式', async () => {
    const { wrapper } = await mountReText({ text: '强调', bold: true, italic: true })
    const style = wrapper.find('span.re-text').attributes('style') ?? ''
    expect(style).toContain('font-weight: 600')
    expect(style).toContain('font-style: italic')
  })

  it('mark 渲染高亮背景 class', async () => {
    const { wrapper } = await mountReText({ text: '标记', mark: true })
    expect(wrapper.find('span.re-text').classes()).toContain('re-text--mark')
  })

  it('点击触发 click 事件并携带原生事件对象', async () => {
    const { wrapper } = await mountReText({ text: '可点击' })
    await wrapper.find('span.re-text').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect((wrapper.emitted('click')?.[0] as MouseEvent[])[0]).toBeInstanceOf(MouseEvent)
  })
})
