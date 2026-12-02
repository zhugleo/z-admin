/**
 * ProTable 自定义查询区插槽：插槽优先、查询闭环、外部参数注入与折叠态。
 * 只断言用户可见行为与请求参数，不依赖组件内部实现。
 */
import { describe, expect, it, vi } from 'vitest'
import { Page } from 'view-ui-plus'
import type { Component } from 'vue'
import ProTable from '@/components/ProTable'
import type { PageResult, ProFormSchema, TableColumn } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

const ROWS = [{ id: 1, name: '订单一' }]
const COLUMNS: TableColumn[] = [{ key: 'name', title: '名称' }]
const SCHEMA: ProFormSchema[] = [
  { field: 'keyword', label: '关键字' },
  { field: 'status', label: '状态' },
  { field: 'dept', label: '部门' },
  { field: 'createdAt', label: '创建时间' },
]

/** 覆盖全部插槽 props 的最小自定义搜索区，按钮用于驱动各项能力 */
const searchSlot = `<template #search="{ model, collapsed, hiddenFieldCount, searchText, resetText, setField, setSearchParams, submit, reset, reload, toggleCollapsed }">
  <div data-testid="custom-search">
    <span data-testid="model-status">{{ model.status }}</span>
    <span data-testid="collapsed">{{ collapsed }}</span>
    <span data-testid="hidden">{{ hiddenFieldCount }}</span>
    <span data-testid="search-text">{{ searchText }}</span>
    <span data-testid="reset-text">{{ resetText }}</span>
    <button data-testid="submit" @click="submit()">查询</button>
    <button data-testid="submit-patch" @click="submit({ keyword: 'admin' })">带参查询</button>
    <button data-testid="set-field" @click="setField('status', 1)">写字段</button>
    <button data-testid="reset" @click="reset()">重置</button>
    <button data-testid="inject" @click="setSearchParams({ dept: 1 }, false)">注入</button>
    <button data-testid="reload" @click="reload()">刷新</button>
    <button data-testid="toggle" @click="toggleCollapsed()">折叠</button>
  </div>
</template>`

function makeRequest() {
  return vi.fn().mockResolvedValue({ list: ROWS, total: 1 } as PageResult)
}

function mountTable(props: Record<string, unknown> = {}, slots: Record<string, Component> = {}) {
  return mountWithPlugins(ProTable, { props, slots })
}

function click(wrapper: Awaited<ReturnType<typeof mountTable>>['wrapper'], id: string) {
  return wrapper.find(`[data-testid="${id}"]`).trigger('click')
}

describe('ProTable 自定义查询区插槽', () => {
  it('传 #search 后渲染自定义内容，不再渲染 schema 驱动的 ProForm', async () => {
    const { wrapper } = await mountTable(
      {
        columns: COLUMNS,
        request: makeRequest(),
        searchSchema: SCHEMA,
        immediate: false,
      },
      { search: searchSlot },
    )
    expect(wrapper.find('[data-testid="custom-search"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ProForm' }).exists()).toBe(false)
    expect(wrapper.find('.re-table-toolbar__search').exists()).toBe(true)
  })

  it('同时传 searchSchema 与 #search 时插槽胜出，不渲染 schema 字段', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request, searchSchema: SCHEMA, immediate: false },
      { search: searchSlot },
    )
    expect(wrapper.findComponent({ name: 'ProForm' }).exists()).toBe(false)
    // 分页器自带输入框，只看查询区内部
    expect(wrapper.find('.re-table-toolbar__search').findAll('input')).toHaveLength(0)
    expect(request).not.toHaveBeenCalled()
  })

  it('submit(params) 合并查询条件、emit search、回到第 1 页并重新请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request, immediate: false },
      { search: searchSlot },
    )
    wrapper.findComponent(Page).vm.$emit('on-change', 2)
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))

    await click(wrapper, 'submit-patch')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.emitted('search')?.[0]).toEqual([{ keyword: 'admin' }])
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, keyword: 'admin' }))
  })

  it('setField 写入的字段随 submit() 带入请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request, immediate: false },
      { search: searchSlot },
    )
    await click(wrapper, 'set-field')
    expect(wrapper.find('[data-testid="model-status"]').text()).toBe('1')
    await click(wrapper, 'submit')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ status: 1 }))
  })

  it('reset 清空查询条件与事件载荷，重新请求且不触发 search', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request, immediate: false },
      { search: searchSlot },
    )
    await click(wrapper, 'set-field')
    await click(wrapper, 'submit')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))

    await click(wrapper, 'reset')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    expect(wrapper.find('[data-testid="model-status"]').text()).toBe('')
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(wrapper.emitted('search')).toHaveLength(1)
    const vm = wrapper.vm as unknown as { getSearchParams: () => Record<string, unknown> }
    expect(vm.getSearchParams()).toEqual({})
  })

  it('setSearchParams(autoSearch=false) 不请求，reload 后参数进入请求', async () => {
    const request = makeRequest()
    const { wrapper } = await mountTable(
      { columns: COLUMNS, request, immediate: false },
      { search: searchSlot },
    )
    await click(wrapper, 'inject')
    expect(request).not.toHaveBeenCalled()
    const vm = wrapper.vm as unknown as { getSearchParams: () => Record<string, unknown> }
    expect(vm.getSearchParams()).toEqual({ dept: 1 })

    await click(wrapper, 'reload')
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ dept: 1 }))
  })

  it('toggleCollapsed 改变 collapsed 与 hiddenFieldCount', async () => {
    const { wrapper } = await mountTable(
      {
        columns: COLUMNS,
        request: makeRequest(),
        searchSchema: SCHEMA,
        searchConfig: {
          defaultCollapsed: true,
          collapsedRows: 2,
          searchText: '筛选',
          resetText: '清空',
        },
        immediate: false,
      },
      { search: searchSlot },
    )
    expect(wrapper.find('[data-testid="collapsed"]').text()).toBe('true')
    expect(wrapper.find('[data-testid="hidden"]').text()).toBe('2')
    expect(wrapper.find('[data-testid="search-text"]').text()).toBe('筛选')
    expect(wrapper.find('[data-testid="reset-text"]').text()).toBe('清空')

    await click(wrapper, 'toggle')
    expect(wrapper.find('[data-testid="collapsed"]').text()).toBe('false')
    expect(wrapper.find('[data-testid="hidden"]').text()).toBe('0')
  })

  it('既不传插槽也不传 schema 时不渲染搜索区', async () => {
    const { wrapper } = await mountTable({
      columns: COLUMNS,
      request: makeRequest(),
      immediate: false,
    })
    expect(wrapper.find('.re-table-toolbar__search').exists()).toBe(false)
  })
})
