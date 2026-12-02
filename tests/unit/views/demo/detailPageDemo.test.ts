/**
 * DetailPage 演示页测试：真实 DetailPage 渲染 render 函数列 / 具名插槽 /
 * 嵌套字段取值 / 长文本省略 + Tooltip。
 */
import { describe, expect, it } from 'vitest'
import DetailPageDemo from '@/views/demo/detail-page-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

describe('demo · DetailPage 示例页', () => {
  it('渲染标题、普通字段与嵌套字段（dept.name）', async () => {
    const { wrapper } = await mountWithPlugins(DetailPageDemo)

    expect(wrapper.text()).toContain('用户详情')
    expect(wrapper.text()).toContain('leo.zhang')
    expect(wrapper.text()).toContain('Leo')
    // items 中的 dept.name 走多级路径取值
    expect(wrapper.text()).toContain('研发中心')
    expect(wrapper.findAll('.re-detail__item')).toHaveLength(6)
  })

  it('render 函数列：status=0 渲染「正常」Tag', async () => {
    const { wrapper } = await mountWithPlugins(DetailPageDemo)

    const statusItem = wrapper
      .findAll('.re-detail__item')
      .find(item => item.text().includes('状态'))
    expect(statusItem).toBeDefined()
    expect(statusItem!.text()).toContain('正常')
    expect(statusItem!.find('.ivu-tag').exists()).toBe(true)
  })

  it('roles 具名插槽：逐个渲染角色 Tag', async () => {
    const { wrapper } = await mountWithPlugins(DetailPageDemo)

    const roleItem = wrapper.findAll('.re-detail__item').find(item => item.text().includes('角色'))
    const tags = roleItem!.findAll('.ivu-tag')
    expect(tags).toHaveLength(2)
    expect(tags.map(tag => tag.text())).toEqual(['admin', 'editor'])
  })

  it('长备注字段走 Ellipsis 省略渲染', async () => {
    const { wrapper } = await mountWithPlugins(DetailPageDemo)

    const remarkItem = wrapper
      .findAll('.re-detail__item')
      .find(item => item.text().includes('备注'))
    expect(remarkItem!.find('.ivu-ellipsis').exists()).toBe(true)
    expect(remarkItem!.text()).toContain('这是一段超长的备注内容')
  })
})
