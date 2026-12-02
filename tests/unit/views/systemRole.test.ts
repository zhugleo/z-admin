/**
 * 角色管理页：静态示例数据经 ProTable 渲染，分页参数驱动本地切片，
 * status 插槽按 0/1 渲染「正常 / 停用」两种 Tag。
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ProTable } from '@/components'
import RolePage from '@/views/system/role/index.vue'
import type { PageResult, TableRequestParams } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

type PageRequest = (params: TableRequestParams) => Promise<PageResult<Record<string, unknown>>>

/** 挂载页面并等待首屏数据渲染 */
async function mountRolePage() {
  const result = await mountWithPlugins(RolePage)
  await flushPromises()
  return result
}

describe('views / 角色管理', () => {
  it('首屏展示示例角色与标题', async () => {
    const { wrapper } = await mountRolePage()
    await vi.waitFor(() => expect(wrapper.text()).toContain('超级管理员'))
    expect(wrapper.text()).toContain('角色管理（示例数据）')
    expect(wrapper.text()).toContain('admin')
    expect(wrapper.text()).toContain('普通用户')
    expect(wrapper.text()).toContain('审计员（只读）')
  })

  it('status 插槽：status=0 渲染「正常」，status=1 渲染「停用」', async () => {
    const { wrapper } = await mountRolePage()
    await vi.waitFor(() => expect(wrapper.text()).toContain('超级管理员'))
    const tags = wrapper.findAll('.ivu-tag').map(tag => tag.text())
    expect(tags.filter(text => text === '正常')).toHaveLength(2)
    expect(tags.filter(text => text === '停用')).toHaveLength(1)
  })

  it('request 按页码切片并返回全量 total', async () => {
    const { wrapper } = await mountRolePage()
    const request = wrapper.findComponent(ProTable).props('request') as PageRequest

    const first = await request({ page: 1, pageSize: 2 })
    expect(first.total).toBe(3)
    expect(first.list.map(row => row.id)).toEqual([1, 2])

    const second = await request({ page: 2, pageSize: 2 })
    expect(second.total).toBe(3)
    expect(second.list.map(row => row.id)).toEqual([3])
  })

  it('分页器 total 与示例数据条数一致', async () => {
    const { wrapper } = await mountRolePage()
    await vi.waitFor(() => expect(wrapper.text()).toContain('超级管理员'))
    expect(wrapper.findComponent({ name: 'Page' }).props('total')).toBe(3)
  })
})
