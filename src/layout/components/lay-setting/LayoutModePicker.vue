<script setup lang="ts">
/**
 * 布局模式图示选择器：用结构缩略图表达菜单分布，替代纯文字分段控件。
 * 仅负责展示与派发选择，布局数据仍由 theme store 持有。
 */
import { Tooltip } from 'view-ui-plus'
import type { LayoutMode } from '@/types/store'

defineOptions({ name: 'LayoutModePicker' })

defineProps<{ modelValue: LayoutMode }>()
const emit = defineEmits<{ 'update:modelValue': [value: LayoutMode] }>()

/** 顺序与设置抽屉展示顺序一致；hint 在悬停时说明菜单分布 */
const options: ReadonlyArray<{ value: LayoutMode; label: string; hint: string }> = [
  {
    value: 'vertical',
    label: '左侧菜单模式',
    hint: '左侧一栏放全部菜单，右侧显示内容',
  },
  {
    value: 'mix',
    label: '左侧菜单混合模式',
    hint: '左侧放一级和二级菜单，右侧显示内容',
  },
  {
    value: 'horizontal',
    label: '顶部菜单模式',
    hint: '顶部一栏放菜单，下方显示内容',
  },
]
</script>

<template>
  <div
    class="lay-setting-layout-grid grid grid-cols-2 gap-3"
    role="radiogroup"
    aria-label="布局模式"
  >
    <Tooltip
      v-for="option in options"
      :key="option.value"
      class="w-full"
      placement="top-end"
      :content="option.hint"
      :delay="0"
      :max-width="220"
      transfer
      transfer-class-name="lay-setting-tooltip"
    >
      <button
        type="button"
        role="radio"
        :aria-checked="option.value === modelValue"
        :aria-label="`${option.label}：${option.hint}`"
        :data-testid="`layout-mode-${option.value}`"
        class="flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg border p-2 shadow-card transition-colors focus-visible:ring-2 focus-visible:ring-primary"
        :class="
          option.value === modelValue
            ? 'border-primary bg-primary-light text-primary'
            : 'border-border-light bg-bg-container text-text-regular hover:border-primary'
        "
        @click="emit('update:modelValue', option.value)"
      >
        <span
          class="flex h-14 w-full items-center gap-1.5 rounded-md border border-border-light bg-bg-elevated p-2"
        >
          <template v-if="option.value === 'vertical'">
            <span class="h-full w-1/4 rounded-sm bg-primary" />
            <span class="flex h-full flex-1 flex-col gap-1.5">
              <span class="h-1/2 rounded-sm bg-primary-light" />
              <span class="h-1/2 rounded-sm bg-primary-light" />
            </span>
          </template>
          <template v-else-if="option.value === 'mix'">
            <span class="h-full w-[14%] rounded-sm bg-primary" />
            <span class="h-full w-[18%] rounded-sm bg-primary-light" />
            <span class="flex h-full flex-1 flex-col gap-1.5">
              <span class="h-1/2 rounded-sm bg-primary-light" />
              <span class="h-1/2 rounded-sm bg-primary-light" />
            </span>
          </template>
          <template v-else>
            <span class="flex h-full w-full flex-col gap-1.5">
              <span class="h-[28%] rounded-sm bg-primary" />
              <span class="min-h-0 flex-1 rounded-sm bg-primary-light" />
            </span>
          </template>
        </span>
        <span class="text-[13px] leading-5">{{ option.label }}</span>
      </button>
    </Tooltip>
  </div>
</template>
