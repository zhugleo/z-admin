<script setup lang="ts">
/**
 * DetailPage 用法示例：render 函数（返回 VNode）、自定义插槽、长文本省略 + Tooltip。
 */
import { h, ref } from 'vue'
import { Card, Tag } from 'view-ui-plus'
import { DetailPage } from '@/components'
import type { DetailItem } from '@/components'

const detail = ref<Record<string, unknown>>({
  username: 'leo.zhang',
  nickname: 'Leo',
  status: 0,
  roles: ['admin', 'editor'],
  remark: '这是一段超长的备注内容，用于验证长文本省略与 Tooltip 完整展示能力。'.repeat(6),
  dept: { name: '研发中心' },
})

const items: DetailItem[] = [
  { field: 'username', label: '账号' },
  { field: 'nickname', label: '昵称' },
  { field: 'dept.name', label: '部门' },
  {
    field: 'status',
    label: '状态',
    render: ({ value }) =>
      h(Tag, { color: value === 0 ? 'success' : 'error' }, () => (value === 0 ? '正常' : '停用')),
  },
  { field: 'roles', label: '角色', slot: 'roles' },
  { field: 'remark', label: '备注', span: 24, ellipsis: true, tooltip: true },
]
</script>

<template>
  <Card title="DetailPage 示例" :bordered="false" dis-hover>
    <DetailPage title="用户详情" :column="3" :data="detail" :items="items">
      <template #roles="{ value }">
        <Tag v-for="role in value as string[]" :key="role" color="primary">{{ role }}</Tag>
      </template>
    </DetailPage>
  </Card>
</template>
