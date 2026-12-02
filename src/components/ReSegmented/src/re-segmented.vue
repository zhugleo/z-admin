<script setup lang="ts">
/**
 * ReSegmented：分段控制器（base 层纯展示，原生按钮 + 令牌变量实现）。
 * 适合在设置面板等场景替代 Radio 组做紧凑互斥切换。
 */
import { computed } from 'vue'
import type { ReSegmentedProps, SegmentedOption, SegmentedOptionInput } from './types'

defineOptions({ name: 'ReSegmented' })

const props = withDefaults(defineProps<ReSegmentedProps>(), {
  disabled: false,
  block: false,
  size: 'default',
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  change: [value: string | number]
}>()

/** 将简写选项归一化为对象 */
function normalize(input: SegmentedOptionInput): SegmentedOption {
  if (typeof input === 'string' || typeof input === 'number') {
    return { label: String(input), value: input, disabled: false }
  }
  return { ...input, label: input.label, disabled: input.disabled === true }
}

const normalizedOptions = computed<SegmentedOption[]>(() => props.options.map(normalize))

function onSelect(option: SegmentedOption): void {
  if (props.disabled || option.disabled || option.value === props.modelValue) return
  emit('update:modelValue', option.value)
  emit('change', option.value)
}

/** 尺寸档位的内边距与字号（原 --small / --default / --large 三档，改由工具类表达） */
const sizeClass = computed(
  () =>
    ({
      small: 'px-2 py-0.5 text-xs',
      default: 'px-3 py-1 text-[13px]',
      large: 'px-4 py-1.5 text-sm',
    })[props.size] ?? 'px-3 py-1 text-[13px]',
)

/**
 * 选项按钮的类名。选中 / 未选中 / 禁用三态的底色与文字色互斥，
 * 必须一次性算出一个分支：同时挂两个颜色工具类时，谁生效取决于产物顺序。
 */
function itemClass(option: SegmentedOption): string[] {
  const disabled = props.disabled || option.disabled === true
  const active = option.value === props.modelValue
  const visual = disabled
    ? 'cursor-not-allowed text-text-placeholder'
    : active
      ? 'is-active bg-bg-container text-primary'
      : 'bg-transparent text-text-regular hover:text-text-primary'
  return [visual, sizeClass.value, props.block ? 'flex-1' : '']
}
</script>

<template>
  <div
    class="re-segmented items-center gap-0.5 rounded bg-bg-hover p-0.5"
    :class="[
      `re-segmented--${size}`,
      block ? 're-segmented--block flex' : 'inline-flex',
      disabled ? 're-segmented--disabled cursor-not-allowed opacity-60' : '',
    ]"
    role="radiogroup"
  >
    <button
      v-for="option in normalizedOptions"
      :key="option.value"
      type="button"
      role="radio"
      class="re-segmented__item cursor-pointer rounded border-0 whitespace-nowrap transition-colors duration-200"
      :aria-checked="option.value === modelValue"
      :disabled="disabled || option.disabled"
      :class="itemClass(option)"
      @click="onSelect(option)"
    >
      <slot name="option" :option="option">{{ option.label }}</slot>
    </button>
  </div>
</template>
