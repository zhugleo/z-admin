<script setup lang="ts">
/**
 * RePerms —— renderless 权限包裹组件（账号数据式权限）。
 *
 * - 只消费 hasPerms（读 useUserStore().permissions），禁止串源到 meta.auths；
 * - renderless：仅条件渲染默认插槽，不渲染任何包裹 DOM，不引入 view-ui-plus；
 * - hasPerms(props.value) 在 computed 中调用，随 Pinia 用户态变化自动显隐；
 * - hook 缺失只 warn 不崩（见 usePermissionSafe）。
 */
import { computed } from 'vue'
import type { AuthCodes } from '@/types/permission'
import { usePermissionSafe } from '@/components/shared/usePermissionSafe'

defineOptions({ name: 'RePerms' })

const props = defineProps<{
  /** 权限码，单值或数组；数组为 AND 语义（全部满足） */
  value: AuthCodes
}>()

const { hasPerms } = usePermissionSafe('RePerms')
const visible = computed(() => hasPerms(props.value))
</script>

<template>
  <slot v-if="visible" />
</template>
