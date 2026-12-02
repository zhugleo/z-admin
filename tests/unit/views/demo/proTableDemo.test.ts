/**
 * ProTable 演示页测试：真实 ProTable + 本地分页模拟接口，
 * 覆盖首屏请求 / 关键字查询 / 字典状态筛选 / 服务端排序 / 多选工具栏联动。
 *
 * 演示页的 request 是页面内本地函数（setTimeout 300ms 模拟网络），
 * 无需 mock 网络层，直接断言异步加载后的表格内容与分页总数。
 */
import { describe, expect, it } from 'vitest'
import { DictSelect } from '@/components'
import { Input, Page, Table } from 'view-ui-plus'
import ProTableDemo from '@/views/demo/pro-table-demo.vue'
import { mountWithPlugins } from '../../../utils/mountWithPlugins'

type Wrapper = Awaited<ReturnType<typeof mountWithPlugins>>['wrapper']

function rowTexts(wrapper: Wrapper): string[] {
  return wrapper.findAll('.ivu-table-tbody tr').map(row => row.text())
}

function queryButton(wrapper: Wrapper) {
  return wrapper.findAll('button').find(button => button.text() === '查询')!
}

describe('demo · ProTable 示例页', () => {
  it('首屏请求：渲染第一页 10 条数据，分页总数 47', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)

    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    expect(rowTexts(wrapper)).toHaveLength(10)
    expect(wrapper.text()).toContain('user_010')
    expect(wrapper.text()).not.toContain('user_011')
    expect(wrapper.findComponent(Page).props('total')).toBe(47)
    // 工具栏插槽
    expect(wrapper.text()).toContain('新增')
    expect(wrapper.text()).toContain('批量删除（0）')
  })

  it('render 列：得分大于 80 渲染「优秀（xx）」，未超过则展示原始分数', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)

    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })
    // 第一页分数为 60-69，先按降序翻到高分区间再校验 render 分支
    expect(rowTexts(wrapper)[0]).toContain('60')
    expect(rowTexts(wrapper)[0]).not.toContain('优秀')

    wrapper.findComponent(Table).vm.$emit('on-sort-change', { key: 'score', order: 'desc' })
    await vi.waitFor(() => expect(wrapper.text()).toContain('优秀（99）'), { timeout: 3000 })

    expect(wrapper.text()).toContain('优秀（90）')
    expect(wrapper.findAll('.re-render-result').length).toBeGreaterThan(0)
  })

  it('createdAt 具名插槽渲染创建时间', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)

    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })
    expect(rowTexts(wrapper)[0]).toContain('2026-11-01')
  })

  it('关键字查询：只返回账号包含关键字的行', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)
    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    wrapper.findComponent(Input).vm.$emit('update:modelValue', 'user_00')
    await queryButton(wrapper).trigger('click')

    await vi.waitFor(() => expect(wrapper.findComponent(Page).props('total')).toBe(9), {
      timeout: 3000,
    })
    const texts = rowTexts(wrapper).join('|')
    expect(texts).toContain('user_009')
    expect(texts).not.toContain('user_010')
  })

  it('字典状态筛选：status=1 时总数为 16', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)
    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    wrapper.findComponent(DictSelect).vm.$emit('update:modelValue', 1)
    await queryButton(wrapper).trigger('click')

    await vi.waitFor(() => expect(wrapper.findComponent(Page).props('total')).toBe(16), {
      timeout: 3000,
    })
  })

  it('服务端排序：得分降序首行为最高分 user_040，升序首行为 user_001', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)
    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    const table = wrapper.findComponent(Table)
    table.vm.$emit('on-sort-change', { key: 'score', order: 'desc' })
    await vi.waitFor(() => expect(rowTexts(wrapper)[0]).toContain('user_040'), { timeout: 3000 })

    table.vm.$emit('on-sort-change', { key: 'score', order: 'asc' })
    await vi.waitFor(() => expect(rowTexts(wrapper)[0]).toContain('user_001'), { timeout: 3000 })
  })

  it('多选：selection-change 同步工具栏计数并启用批量删除', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)
    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    const batchDelete = () =>
      wrapper.findAll('button').find(button => button.text().includes('批量删除'))!
    expect(batchDelete().attributes('disabled')).toBeDefined()

    wrapper.findComponent(Table).vm.$emit('on-selection-change', [{ id: 1 }, { id: 2 }])
    await Promise.resolve()

    expect(wrapper.text()).toContain('批量删除（2）')
    expect(batchDelete().attributes('disabled')).toBeUndefined()
  })

  it('翻页：点击第 2 页请求下一页数据', async () => {
    const { wrapper } = await mountWithPlugins(ProTableDemo)
    await vi.waitFor(() => expect(wrapper.text()).toContain('user_001'), { timeout: 3000 })

    wrapper.findComponent(Page).vm.$emit('on-change', 2)
    await vi.waitFor(() => expect(rowTexts(wrapper)[0]).toContain('user_011'), { timeout: 3000 })
    expect(rowTexts(wrapper)).toHaveLength(10)
  })
})
