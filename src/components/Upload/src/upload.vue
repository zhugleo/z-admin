<script setup lang="ts">
/**
 * Upload —— 上传组件（组件 B / T11）。
 *
 * - request 适配：自定义上传函数（对接 HttpClient），resolve 返回文件 URL；
 *   未配置 request 时走原生 action 上传；
 * - 类型/大小/数量校验：before-upload 阶段拦截，超限不发起请求并提示；
 * - 进度：自定义上传模拟进度条，原生上传走 iView 内建进度；
 * - 预览/删除：预览弹 Modal 展示图片，删除同步 modelValue。
 */
import { computed, ref } from 'vue'
import { Upload, Button, Icon, Progress, Modal, Message } from 'view-ui-plus'
import type { UploadProps, UploadFileItem } from './types'

defineOptions({ name: 'ReUpload' })

const props = withDefaults(defineProps<UploadProps>(), {
  modelValue: () => [],
  action: '',
  request: undefined,
  accept: undefined,
  format: undefined,
  maxSize: 5,
  maxCount: 5,
  multiple: false,
  drag: false,
  disabled: false,
  tip: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', urls: string[]): void
  (e: 'success', item: UploadFileItem): void
  (e: 'error', error: unknown): void
  (e: 'remove', item: UploadFileItem): void
}>()

/** 内部文件列表 = modelValue 映射（finished）+ 上传中队列（uploading） */
const uploadingFiles = ref<UploadFileItem[]>([])

/** 从 URL 推导文件名 */
function nameFromUrl(url: string): string {
  const pathname = url.split('?')[0] ?? url
  const basename = pathname.split('/').pop() ?? url
  return decodeURIComponent(basename)
}

/** modelValue → finished 文件列表 */
const finishedFiles = computed<UploadFileItem[]>(() =>
  (props.modelValue ?? []).map(url => ({
    url,
    name: nameFromUrl(url),
    status: 'finished' as const,
    percent: 100,
  })),
)

const fileList = computed<UploadFileItem[]>(() => [...finishedFiles.value, ...uploadingFiles.value])

/** 同步 URL 列表到 modelValue（finished 文件的 url 顺序即列表顺序） */
function syncModelValue(urls: string[]): void {
  emit('update:modelValue', [...urls])
}

const previewVisible = ref(false)
const previewUrl = ref('')

function handlePreview(item: UploadFileItem): void {
  if (!item.url) return
  previewUrl.value = item.url
  previewVisible.value = true
}

function handleRemove(item: UploadFileItem): void {
  if (item.status === 'uploading') {
    uploadingFiles.value = uploadingFiles.value.filter(f => f !== item)
    return
  }
  const urls = (props.modelValue ?? []).filter(url => url !== item.url)
  syncModelValue(urls)
  emit('remove', item)
}

/** 校验：类型（后缀）/ 大小（MB）/ 数量上限 */
function validateFile(file: File): string | null {
  if (props.format?.length) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    const allowed = props.format.map(f => f.toLowerCase())
    if (!allowed.includes(ext)) return `文件格式不正确，仅支持 ${props.format.join(' / ')}`
  }
  if (props.maxSize && file.size > props.maxSize * 1024 * 1024) {
    return `文件大小超出 ${props.maxSize}MB 限制`
  }
  if ((props.modelValue?.length ?? 0) + uploadingFiles.value.length >= props.maxCount) {
    return `最多上传 ${props.maxCount} 个文件`
  }
  return null
}

// 自定义上传的模拟进度：interval 至 90%，终态（成功/失败）时清理
const timers = new Map<UploadFileItem, ReturnType<typeof setInterval>>()

function startProgress(item: UploadFileItem): void {
  const timer = setInterval(() => {
    item.percent = Math.min(90, (item.percent ?? 0) + 10)
  }, 200)
  timers.set(item, timer)
}

function stopProgress(item: UploadFileItem, finalPercent: number): void {
  const timer = timers.get(item)
  if (timer) clearInterval(timer)
  timers.delete(item)
  item.percent = finalPercent
}

/** before-upload：先校验；配置了 request 则接管上传并阻止 iView 默认行为 */
function handleBeforeUpload(file: File): boolean {
  const error = validateFile(file)
  if (error) {
    Message.warning(error)
    return false
  }
  if (props.request) {
    void customUpload(file)
    return false
  }
  // 原生上传：挂 size 等信息到文件对象，on-success 时可读
  return true
}

/** 自定义上传：request(file) → URL → 追加到 modelValue */
async function customUpload(file: File): Promise<void> {
  if (!props.request) return
  const item: UploadFileItem = {
    name: file.name,
    size: file.size,
    status: 'uploading',
    percent: 0,
    raw: file,
  }
  uploadingFiles.value.push(item)
  startProgress(item)
  try {
    const url = await props.request(file)
    stopProgress(item, 100)
    uploadingFiles.value = uploadingFiles.value.filter(f => f !== item)
    syncModelValue([...(props.modelValue ?? []), url])
    emit('success', { ...item, url, status: 'finished', percent: 100 })
  } catch (error) {
    stopProgress(item, 0)
    uploadingFiles.value = uploadingFiles.value.filter(f => f !== item)
    Message.error(`文件 ${file.name} 上传失败`)
    emit('error', error)
  }
}

/** 原生上传成功：从响应中提取 URL */
function handleSuccess(response: unknown, file: UploadFileItem & { response?: unknown }): void {
  const url = extractUrl(response)
  if (!url) {
    Message.error(`文件 ${file.name ?? ''} 上传失败：响应中未找到文件地址`)
    emit('error', response)
    return
  }
  syncModelValue([...(props.modelValue ?? []), url])
  emit('success', { name: file.name, url, status: 'finished', percent: 100 })
}

/** 从响应中提取文件 URL：支持 ApiResponse<T> / { url } / 纯字符串 */
function extractUrl(response: unknown): string | null {
  if (typeof response === 'string') return response
  if (response && typeof response === 'object') {
    const record = response as Record<string, unknown>
    if (typeof record.url === 'string') return record.url
    if (record.data && typeof record.data === 'object') {
      const data = record.data as Record<string, unknown>
      if (typeof data.url === 'string') return data.url
    }
    if (typeof record.data === 'string') return record.data
  }
  return null
}

function handleError(error: unknown): void {
  Message.error('文件上传失败，请稍后重试')
  emit('error', error)
}

/** 清空全部文件 */
function clearFiles(): void {
  uploadingFiles.value = []
  syncModelValue([])
}

defineExpose({ clearFiles, fileList })
</script>

<template>
  <div class="re-upload">
    <Upload
      :action="request ? '' : action"
      :accept="accept"
      :format="format"
      :max-size="maxSize"
      :before-upload="handleBeforeUpload"
      :on-success="handleSuccess"
      :on-error="handleError"
      :show-upload-list="false"
      :multiple="multiple"
      :type="drag ? 'drag' : 'select'"
      :disabled="disabled"
    >
      <template v-if="drag">
        <div class="re-upload__drag">
          <Icon type="ios-cloud-upload" :size="36" />
          <p>点击或拖拽文件到此处上传</p>
        </div>
      </template>
      <template v-else>
        <Button icon="ios-cloud-upload-outline" :disabled="disabled || fileList.length >= maxCount">
          选择文件
        </Button>
      </template>
    </Upload>

    <div
      v-if="tip && fileList.length < maxCount"
      class="re-upload__tip mt-1.5 text-xs text-text-secondary"
    >
      {{ tip }}
    </div>

    <ul class="re-upload__list mx-0 mt-2 mb-0 list-none p-0">
      <li
        v-for="(item, index) in fileList"
        :key="`${item.url ?? item.name}-${index}`"
        class="re-upload__item flex items-center gap-2 text-[13px] leading-7"
      >
        <Icon :type="item.status === 'fail' ? 'ios-alert' : 'ios-document-outline'" />
        <span class="re-upload__name min-w-0 flex-1 truncate" :title="item.name">{{
          item.name
        }}</span>
        <Progress
          v-if="item.status === 'uploading'"
          :percent="item.percent ?? 0"
          hide-info
          class="re-upload__progress max-w-40"
        />
        <span v-else-if="item.status === 'fail'" class="re-upload__fail">上传失败</span>
        <span class="re-upload__actions inline-flex cursor-pointer gap-1.5 text-text-secondary">
          <Icon v-if="item.url" type="ios-eye-outline" @click="handlePreview(item)" />
          <Icon v-if="!disabled" type="ios-trash-outline" @click="handleRemove(item)" />
        </span>
      </li>
    </ul>

    <Modal v-model="previewVisible" title="文件预览" footer-hide :width="640">
      <img :src="previewUrl" class="re-upload__preview max-w-full" alt="预览" />
    </Modal>
  </div>
</template>
