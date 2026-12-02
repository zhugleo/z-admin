<script setup lang="ts">
/**
 * DictSelect —— 字典下拉选择器。
 *
 * - dictCode 自动取字典：经全局 dictLoader（复用 useDictAdapter + data 层
 *   getDictWithCache 版本号缓存），同一字典版本只请求一次；
 * - localOptions：本地静态选项（无 dictCode 场景），优先级高于字典；
 * - remoteMethod：远程搜索（remote 模式，keyword 由调用方过滤）；
 * - 回显：选项异步加载完成后，Select 自动按 value 匹配 label 展示。
 */
import { computed, ref, watch } from 'vue'
import { Select, Option } from 'view-ui-plus'
import { loadDictItems, getDictItems } from '@/components/shared/dictLoader'
import type { DictItem } from '@/types/components'
import type { DictSelectProps } from './types'

defineOptions({ name: 'DictSelect' })

const props = withDefaults(defineProps<DictSelectProps>(), {
  modelValue: undefined,
  dictCode: '',
  localOptions: undefined,
  fetcher: undefined,
  remoteMethod: undefined,
  multiple: false,
  clearable: true,
  filterable: true,
  placeholder: '请选择',
  size: undefined,
  disabled: false,
  transfer: true,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: DictSelectProps['modelValue']): void
  (e: 'change', value: DictSelectProps['modelValue']): void
}>()

/** 远程搜索结果（remote 模式专用） */
const remoteItems = ref<DictItem[]>([])
const remoteSearching = ref(false)

/** 当前生效选项：localOptions > 远程搜索结果 > 字典缓存 */
const options = computed<DictItem[]>(() => {
  if (props.localOptions) return props.localOptions
  if (props.remoteMethod) return remoteItems.value
  return getDictItems(props.dictCode)
})

/** 加载字典（fetcher 可注入覆盖，默认走全局单例） */
function fetchOptions(dictCode: string): Promise<DictItem[]> {
  if (props.fetcher) return props.fetcher(dictCode)
  loadDictItems(dictCode)
  return Promise.resolve(getDictItems(dictCode))
}

watch(
  () => props.dictCode,
  code => {
    remoteItems.value = []
    if (code && !props.localOptions) void fetchOptions(code)
  },
  { immediate: true },
)

/** iView Select remote 模式：Select 内部在 query 变化时调用 remote-method，
 *  这里包装一层以维护 loading 状态并把结果同步进 options */
function handleRemoteQuery(keyword: string): Promise<DictItem[]> {
  if (!props.remoteMethod) return Promise.resolve([])
  remoteSearching.value = true
  return props
    .remoteMethod(keyword)
    .then(items => {
      remoteItems.value = items
      return items
    })
    .finally(() => {
      remoteSearching.value = false
    })
}

function handleChange(value: DictSelectProps['modelValue']): void {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 重新加载字典（绕过组件层缓存判断） */
async function reload(): Promise<void> {
  if (!props.dictCode) return
  if (props.fetcher) {
    remoteItems.value = await props.fetcher(props.dictCode)
    return
  }
  await fetchOptions(props.dictCode)
}

defineExpose({ reload, options })
</script>

<template>
  <Select
    :model-value="modelValue"
    :multiple="multiple"
    :clearable="clearable"
    :filterable="filterable"
    :remote-method="remoteMethod ? handleRemoteQuery : undefined"
    :loading="remoteSearching"
    :loading-text="remoteSearching ? '搜索中...' : '加载中...'"
    :placeholder="placeholder"
    :size="size"
    :disabled="disabled"
    :transfer="transfer"
    @on-change="handleChange"
  >
    <Option
      v-for="item in options"
      :key="String(item.value)"
      :value="item.value"
      :label="item.label"
      :disabled="item.disabled"
    >
      {{ item.label }}
    </Option>
  </Select>
</template>
