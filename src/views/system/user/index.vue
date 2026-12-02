<script setup lang="ts">
/**
 * 用户管理：ProTable 列表（查询/分页/服务端排序）+ ReDialog + ProForm 新增编辑
 * + Poptip 行内删除确认。数据来自 Mock（api/system.ts）。
 */
import { reactive, ref } from 'vue'
import { Button, Message, Poptip } from 'view-ui-plus'
import { ProTable, ProForm } from '@/components'
import ReDialog from '@/components/ReDialog'
import type { ProFormInstance, ProTableInstance } from '@/components'
import type { ProFormSchema, TableColumn, TableRequestParams } from '@/types/components'
import type { PageResult, UserPayload, UserVO } from '@/types/api'
import { createUser, deleteUser, getUserList, updateUser } from '@/api/system'

const tableRef = ref<ProTableInstance>()
const formRef = ref<ProFormInstance>()

/** 对话框态：null = 新增，有值 = 编辑该行 */
const editingRow = ref<UserVO | null>(null)
const dialogVisible = ref(false)
const submitting = ref(false)
const dialogForm = reactive<Record<string, unknown>>({
  username: '',
  nickname: '',
  mobile: '',
  email: '',
  status: 0,
})

const columns: TableColumn[] = [
  { key: 'username', title: '账号', minWidth: 120, sortable: 'custom' },
  { key: 'nickname', title: '昵称', minWidth: 120 },
  { key: 'mobile', title: '手机号', width: 140 },
  { key: 'email', title: '邮箱', minWidth: 180, ellipsis: true, tooltip: true },
  { key: 'status', title: '状态', width: 100, dictCode: 'sys_normal_disable' },
  { key: 'createdAt', title: '创建时间', width: 180, sortable: 'custom' },
  { key: 'actions', title: '操作', width: 140, fixed: 'right', slot: 'actions' },
]

const searchSchema: ProFormSchema[] = [
  { field: 'keyword', label: '关键字', component: 'input' },
  { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_normal_disable' },
]

const formSchema: ProFormSchema[] = [
  {
    field: 'username',
    label: '账号',
    component: 'input',
    rules: [{ required: true, message: '请输入账号' }],
  },
  {
    field: 'nickname',
    label: '昵称',
    component: 'input',
    rules: [{ required: true, message: '请输入昵称' }],
  },
  { field: 'mobile', label: '手机号', component: 'input' },
  {
    field: 'email',
    label: '邮箱',
    component: 'input',
    rules: [{ pattern: '^[\\w.-]+@[\\w-]+(\\.[\\w-]+)+$', message: '邮箱格式不正确' }],
  },
  { field: 'status', label: '状态', component: 'dictSelect', dictCode: 'sys_normal_disable' },
]

/** ProTable request：组件参数 → UserQuery（返回按组件契约收敛为 Record 行类型） */
function fetchPage(params: TableRequestParams): Promise<PageResult<Record<string, unknown>>> {
  return getUserList({
    pageNum: params.page,
    pageSize: params.pageSize,
    keyword: typeof params.keyword === 'string' ? params.keyword : undefined,
    status: typeof params.status === 'number' ? params.status : undefined,
    sortField: typeof params.sortField === 'string' ? params.sortField : undefined,
    sortOrder: params.sortOrder === false ? false : params.sortOrder,
  }).then(res => res.data as unknown as PageResult<Record<string, unknown>>)
}

function openCreate(): void {
  editingRow.value = null
  Object.assign(dialogForm, { username: '', nickname: '', mobile: '', email: '', status: 0 })
  dialogVisible.value = true
}

function openEdit(row: Record<string, unknown>): void {
  editingRow.value = row as unknown as UserVO
  Object.assign(dialogForm, {
    username: row.username,
    nickname: row.nickname,
    mobile: row.mobile ?? '',
    email: row.email ?? '',
    status: row.status,
  })
  dialogVisible.value = true
}

/** 对话框确定：校验 → 提交新增/编辑 → 刷新列表 */
async function handleDialogOk(): Promise<void> {
  const ok = await formRef.value?.validate()
  if (!ok) return
  submitting.value = true
  try {
    const payload = { ...dialogForm } as unknown as UserPayload
    if (editingRow.value) {
      await updateUser(editingRow.value.id, payload)
      Message.success('编辑成功')
    } else {
      await createUser(payload)
      Message.success('新增成功')
    }
    dialogVisible.value = false
    await tableRef.value?.reload(true)
  } catch {
    Message.error('提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

/**
 * 删除单行（由 Poptip 二次确认触发）。
 * rules/DESIGN.md §4.6：轻量确认用 Popconfirm 而非 Modal，避免打断用户当前操作流；
 * view-ui-plus 无 Popconfirm 组件，等价能力是 <Poptip confirm>。
 */
async function handleDelete(row: Record<string, unknown>): Promise<void> {
  try {
    await deleteUser(Number(row.id))
    Message.success('删除成功')
    // resetPage=true：删除后回第一页重取，避免停在已空的末页（ProTable 不做页码钳制）
    await tableRef.value?.reload(true)
  } catch {
    Message.error('删除失败，请稍后重试')
  }
}
</script>

<template>
  <ProTable
    ref="tableRef"
    :columns="columns"
    :request="fetchPage"
    :search-schema="searchSchema"
    row-key="id"
    :page-size="10"
    title="用户管理"
    storage-key="system-user"
  >
    <template #toolbar>
      <Button type="primary" @click="openCreate">新增用户</Button>
    </template>

    <template #actions="{ row }">
      <Button type="text" size="small" @click="openEdit(row)">编辑</Button>
      <!-- 行内二次确认：transfer 避免被表格 fixed 列与滚动容器裁切 -->
      <Poptip
        confirm
        transfer
        title="确定删除该用户吗？删除后不可恢复。"
        ok-text="删除"
        cancel-text="取消"
        @on-ok="handleDelete(row)"
      >
        <Button type="text" size="small" class="is-danger">删除</Button>
      </Poptip>
    </template>
  </ProTable>

  <ReDialog
    v-model="dialogVisible"
    :title="editingRow ? '编辑用户' : '新增用户'"
    :close-on-ok="false"
    :mask-closable="false"
    @ok="handleDialogOk"
  >
    <ProForm ref="formRef" v-model="dialogForm" :schema="formSchema" hide-action />
  </ReDialog>
</template>
