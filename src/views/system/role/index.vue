<script setup lang="ts">
/**
 * 角色管理：ProTable 本地示例数据（Mock 未提供角色接口，静态列表演示用法；
 * 真实场景把 fetchPage 换成角色管理接口即可）。
 */
import { Tag } from 'view-ui-plus'
import { ProTable } from '@/components'
import type { PageResult } from '@/types/api'
import type { TableColumn, TableRequestParams } from '@/types/components'

type RoleRow = {
  id: number
  code: string
  name: string
  permissionSummary: string
  status: number
  createdAt: string
}

const columns: TableColumn[] = [
  { key: 'code', title: '角色编码', width: 140, sortable: true },
  { key: 'name', title: '角色名称', minWidth: 140 },
  { key: 'permissionSummary', title: '权限摘要', minWidth: 200, ellipsis: true, tooltip: true },
  { key: 'status', title: '状态', width: 100, slot: 'status' },
  { key: 'createdAt', title: '创建时间', width: 180 },
]

/** 静态示例数据 */
const roleData: RoleRow[] = [
  {
    id: 1,
    code: 'admin',
    name: '超级管理员',
    permissionSummary: '*:*:*（全部权限）',
    status: 0,
    createdAt: '2026-01-01 09:00:00',
  },
  {
    id: 2,
    code: 'common',
    name: '普通用户',
    permissionSummary: 'demo:view / demo:edit',
    status: 0,
    createdAt: '2026-01-02 10:00:00',
  },
  {
    id: 3,
    code: 'auditor',
    name: '审计员（只读）',
    permissionSummary: 'demo:view',
    status: 1,
    createdAt: '2026-01-03 15:30:00',
  },
]

function fetchPage(params: TableRequestParams): Promise<PageResult<RoleRow>> {
  const start = (params.page - 1) * params.pageSize
  return Promise.resolve({
    list: roleData.slice(start, start + params.pageSize),
    total: roleData.length,
  })
}
</script>

<template>
  <ProTable
    :columns="columns"
    :request="fetchPage"
    row-key="id"
    :page-size="10"
    title="角色管理（示例数据）"
  >
    <template #status="{ row }">
      <Tag :color="row.status === 0 ? 'success' : 'error'">
        {{ row.status === 0 ? '正常' : '停用' }}
      </Tag>
    </template>
  </ProTable>
</template>
