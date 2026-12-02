<script setup lang="ts">
/**
 * ReCol：view-ui-plus Col 的语义化透传封装（base 层）。
 * Props 全量类型化；未声明的透传 attrs（如 class/style）由 fallthrough 处理。
 */
import { computed } from 'vue'
import { Col } from 'view-ui-plus'
import type { ReColProps, ReColResponsive } from './types'

defineOptions({ name: 'ReCol' })

const props = withDefaults(defineProps<ReColProps>(), {
  span: undefined,
  order: undefined,
  offset: undefined,
  push: undefined,
  pull: undefined,
  xs: undefined,
  sm: undefined,
  md: undefined,
  lg: undefined,
  xl: undefined,
  xxl: undefined,
})

/** 类型桥接：view-ui-plus Col 的 d.ts 将响应式断点声明为 string | object（缺 number），
 *  运行时实际支持 number；此处统一断言，不改运行时行为 */
function toIViewResponsive(v: ReColResponsive | undefined): string | object | undefined {
  return v as unknown as string | object | undefined
}

/** 仅透传已显式设置的属性，避免 undefined 覆盖 Col 内部默认值 */
const colProps = computed(() => ({
  span: props.span,
  order: props.order,
  offset: props.offset,
  push: props.push,
  pull: props.pull,
  xs: toIViewResponsive(props.xs),
  sm: toIViewResponsive(props.sm),
  md: toIViewResponsive(props.md),
  lg: toIViewResponsive(props.lg),
  xl: toIViewResponsive(props.xl),
  xxl: toIViewResponsive(props.xxl),
}))
</script>

<template>
  <Col v-bind="colProps">
    <slot />
  </Col>
</template>
