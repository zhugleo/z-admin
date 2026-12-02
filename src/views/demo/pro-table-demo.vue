<script setup lang="ts">
/**
 * ProTable 用法示例：查询（input + dictSelect）/ 分页 / 服务端排序 / 多选 /
 * 工具栏插槽 / 单元格插槽 / 字典列渲染 / 命令式 reload。
 */
import { Button } from 'view-ui-plus'
import { ProTable } from '@/components'
import type { TableColumn, TableRequestParams } from '@/types/components'
import type { PageResult } from '@/types/api'

type UserRow = {
  id: number
  username: string
  status: number
  score: number
  createdAt: string
}

const columns: TableColumn[] = [
  { key: 'username', title: '账号', sortable: 'custom', ellipsis: true, tooltip: true },
  { key: 'status', title: '状态', width: 120, dictCode: 'sys_normal_disable' },
  {
    key: 'score',
    title: '得分',
    width: 120,
    sortable: 'custom',
    render: ({ row }) => (Number(row.score) > 80 ? `优秀（${row.score}）` : String(row.score)),
  },
  { key: 'createdAt', title: '创建时间', width: 180, slot: 'createdAt' },
]

const searchSchema = [
  { field: 'keyword', label: '关键字', component: 'input' },
  { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_normal_disable' },
  { field: 'mobile', label: '手机号', component: 'input' },
  { field: 'score', label: '最低得分', component: 'inputNumber' },
]

const allRows: UserRow[] = Array.from({ length: 47 }, (_, i) => ({
  id: i + 1,
  username: `user_${String(i + 1).padStart(3, '0')}`,
  status: i % 3 === 0 ? 1 : 0,
  score: 60 + (i % 40),
  createdAt: `2026-11-${String((i % 20) + 1).padStart(2, '0')} 10:2${i % 6}:00`,
}))

/** 模拟分页接口：入参 TableRequestParams，返回 PageResult（与 HttpClient 契约一致） */
function fetchUserPage(params: TableRequestParams): Promise<PageResult<UserRow>> {
  return new Promise(resolve => {
    setTimeout(() => {
      const keyword = typeof params.keyword === 'string' ? params.keyword : ''
      const status = params.status as number | undefined
      const minScore = typeof params.score === 'number' ? params.score : undefined
      let list = allRows.filter(
        row =>
          (!keyword || row.username.includes(keyword)) &&
          (status === undefined || status === null || row.status === status) &&
          (minScore === undefined || row.score >= minScore),
      )
      if (params.sortField === 'score' && params.sortOrder) {
        list = [...list].sort((a, b) =>
          params.sortOrder === 'asc' ? a.score - b.score : b.score - a.score,
        )
      }
      const start = (params.page - 1) * params.pageSize
      resolve({ list: list.slice(start, start + params.pageSize), total: list.length })
    }, 300)
  })
}
</script>

<template>
  <ProTable
    :columns="columns"
    :request="fetchUserPage"
    :search-schema="searchSchema"
    :search-config="{ defaultCollapsed: true, collapsedRows: 2 }"
    selectable
    row-key="id"
    :page-size="10"
    storage-key="demo-user-table"
  >
    <template #toolbar>
      <Button type="primary" icon="md-add">新增</Button>
    </template>

    <template #selection-alert-actions="{ selection }">
      <Button icon="md-trash" :disabled="selection.length === 0">
        批量删除（{{ selection.length }}）
      </Button>
    </template>

    <template #createdAt="{ row }">
      <span class="text-text-secondary">{{ row.createdAt }}</span>
    </template>
  </ProTable>
</template>
