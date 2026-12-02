<script setup lang="ts">
/**
 * Upload 用法示例：自定义 request（适配 HttpClient）、类型/大小/数量校验、
 * 进度、预览/删除、modelValue 同步。
 */
import { ref } from 'vue'
import { Card, Message } from 'view-ui-plus'
import { Upload } from '@/components'
import type { UploadRequest } from '@/components'

const avatar = ref<string[]>(['https://file.iviewui.com/images/image-demo-1.jpg'])

/** 模拟上传：resolve 文件 URL（真实场景对接 HttpClient 的上传接口） */
const uploadFile: UploadRequest = file =>
  new Promise(resolve => {
    setTimeout(() => {
      Message.info(`已上传：${file.name}`)
      resolve(`https://cdn.example.com/uploads/${encodeURIComponent(file.name)}`)
    }, 1500)
  })
</script>

<template>
  <Card title="Upload 示例" :bordered="false" dis-hover>
    <Upload
      v-model="avatar"
      :request="uploadFile"
      :format="['jpg', 'jpeg', 'png']"
      :max-size="2"
      :max-count="3"
      multiple
      tip="支持 jpg/png，单文件不超过 2MB，最多 3 个"
    />
    <div class="mt-4 text-text-secondary">modelValue：{{ avatar }}</div>
  </Card>
</template>
