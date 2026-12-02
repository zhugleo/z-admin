<script setup lang="ts">
/**
 * ReText：语义化纯展示文本（base 层纯展示，不依赖 UI 库）。
 * 颜色全部走 --admin-* 令牌变量；截断用 CSS ellipsis / line-clamp 实现。
 */
import { computed } from 'vue'
import type { CSSProperties } from 'vue'
import type { ReTextProps } from './types'

defineOptions({ name: 'ReText' })

const props = withDefaults(defineProps<ReTextProps>(), {
  text: '',
  type: 'default',
  size: undefined,
  tag: 'span',
  truncated: false,
  bold: false,
  italic: false,
  mark: false,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

/** 语义类型 → 令牌变量映射（default 不输出颜色，继承父级） */
const TYPE_COLOR_VARS: Record<Exclude<NonNullable<ReTextProps['type']>, 'default'>, string> = {
  primary: 'var(--admin-color-primary, #2d8cf0)',
  success: 'var(--admin-color-success, #19be6b)',
  warning: 'var(--admin-color-warning, #ff9900)',
  danger: 'var(--admin-color-danger, #ed4014)',
  info: 'var(--admin-color-info, #2db7f5)',
}

const lineHeight = 1.6

const textStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {
    fontWeight: props.bold ? 600 : undefined,
    fontStyle: props.italic ? 'italic' : undefined,
  }
  if (props.type !== 'default') style.color = TYPE_COLOR_VARS[props.type]
  if (props.size !== undefined) {
    style.fontSize = typeof props.size === 'number' ? `${props.size}px` : props.size
  }
  if (props.truncated === true) {
    style.overflow = 'hidden'
    style.textOverflow = 'ellipsis'
    style.whiteSpace = 'nowrap'
  } else if (typeof props.truncated === 'number' && props.truncated > 0) {
    style.display = '-webkit-box'
    style.WebkitBoxOrient = 'vertical'
    style.WebkitLineClamp = String(props.truncated)
    style.overflow = 'hidden'
    style.lineHeight = String(lineHeight)
  }
  return style
})
</script>

<template>
  <component
    :is="tag"
    class="re-text"
    :class="{ 're-text--mark bg-primary-light px-0.5': mark }"
    :style="textStyle"
    @click="emit('click', $event)"
  >
    <slot>{{ text }}</slot>
  </component>
</template>
