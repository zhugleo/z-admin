<script setup lang="ts">
/**
 * ReAuth —— renderless 权限包裹组件（路由声明式权限）。
 *
 * - 只消费 hasAuth（读 route.meta.auths），禁止串源到 permissions；
 * - renderless：仅条件渲染默认插槽，不渲染任何包裹 DOM，不引入 view-ui-plus；
 * - hasAuth(props.value) 在 computed 中调用，随 Pinia / 路由变化自动显隐；
 * - hook 缺失只 warn 不崩（见 usePermissionSafe）。
 */
import { computed } from 'vue'
import type { AuthCodes } from '@/types/permission'
import { usePermissionSafe } from '@/components/shared/usePermissionSafe'

defineOptions({ name: 'ReAuth' })

const props = defineProps<{
  /** 权限码，单值或数组；数组为 AND 语义（全部满足） */
  value: AuthCodes
}>()

const { hasAuth } = usePermissionSafe('ReAuth')
const visible = computed(() => hasAuth(props.value))
</script>

<template>
  <slot v-if="visible" />
</template>
