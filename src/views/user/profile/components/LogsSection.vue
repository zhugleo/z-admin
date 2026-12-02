<script setup lang="ts">
/**
 * 安全日志分区：表格 + 分页，进入时取第一页，分页变化再拉取。
 */
import { onMounted, ref } from 'vue'
import { Page, Table } from 'view-ui-plus'
import { getSecurityLogs, type SecurityLogVO } from '@/api/user'
import { RESULT_CODE } from '@/utils/http/constants'

defineOptions({ name: 'LogsSection' })

const logs = ref<SecurityLogVO[]>([])
const logTotal = ref(0)
const logColumns = [
  { title: '详情', key: 'detail', minWidth: 140 },
  { title: 'IP 地址', key: 'ip', minWidth: 140 },
  { title: '地点', key: 'location', minWidth: 170 },
  { title: '操作系统', key: 'os', minWidth: 110 },
  { title: '浏览器类型', key: 'browser', minWidth: 110 },
  { title: '时间', key: 'time', minWidth: 170 },
]

async function loadLogs(page = 1): Promise<void> {
  const res = await getSecurityLogs({ page, pageSize: 10 })
  if (res.code !== RESULT_CODE.SUCCESS) return
  logs.value = res.data.list
  logTotal.value = res.data.total
}

onMounted(() => {
  void loadLogs()
})
</script>

<template>
  <div>
    <h2 class="profile-title mb-6 text-lg font-semibold text-text-primary">安全日志</h2>
    <Table :columns="logColumns" :data="logs" size="small" />
    <div class="profile-pager mt-4 flex justify-end">
      <Page
        :total="logTotal"
        :page-size="10"
        :current="1"
        size="small"
        @on-change="(page: number) => loadLogs(page)"
      />
    </div>
  </div>
</template>
