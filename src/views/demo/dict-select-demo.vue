<script setup lang="ts">
/**
 * DictSelect 用法示例：dictCode 自动取字典（版本号缓存，同字典只请求一次）、
 * 本地静态选项、多选、远程搜索、回显。
 */
import { ref } from 'vue'
import { Card } from 'view-ui-plus'
import { DictSelect } from '@/components'
import type { DictItem } from '@/types/components'

const dictValue = ref<string | number>()
const multiValue = ref<Array<string | number>>([])
const localValue = ref<string>()
const remoteValue = ref<string>()

const localOptions: DictItem[] = [
  { value: 1, label: '本地选项一' },
  { value: 2, label: '本地选项二', disabled: true },
  { value: 3, label: '本地选项三' },
]

/** 远程搜索示例：本地过滤模拟（真实场景调 getDictWithCache({ keyword })） */
const allRemoteItems: DictItem[] = Array.from({ length: 20 }, (_, i) => ({
  value: `remote_${i + 1}`,
  label: `远程字典项 ${i + 1}`,
}))

function remoteSearch(keyword: string): Promise<DictItem[]> {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(allRemoteItems.filter(item => item.label.includes(keyword)))
    }, 400)
  })
}
</script>

<template>
  <Card title="DictSelect 示例" :bordered="false" dis-hover>
    <div style="display: grid; gap: 12px; max-width: 420px">
      <div>
        <p>字典编码（sys_yes_no，回显值 Y）：</p>
        <DictSelect v-model="dictValue" dict-code="sys_yes_no" style="width: 100%" />
      </div>
      <div>
        <p>字典多选（sys_normal_disable）：</p>
        <DictSelect
          v-model="multiValue"
          dict-code="sys_normal_disable"
          multiple
          style="width: 100%"
        />
      </div>
      <div>
        <p>本地静态选项：</p>
        <DictSelect v-model="localValue" :local-options="localOptions" style="width: 100%" />
      </div>
      <div>
        <p>远程搜索：</p>
        <DictSelect
          v-model="remoteValue"
          :remote-method="remoteSearch"
          placeholder="输入关键字搜索"
          style="width: 100%"
        />
      </div>
    </div>
  </Card>
</template>
