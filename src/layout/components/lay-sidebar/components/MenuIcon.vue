<script setup lang="ts">
/**
 * 菜单图标渲染器 —— 菜单侧的策略层，真正的渲染统一交给 ReIcon。
 *
 * - icon 为字符串（ivu/、local/ 等协议）或组件：可解析时交给 ReIcon；
 * - 无法解析或缺失：退回标题首字占位，保证菜单不会出现空白位。
 */
import { computed, watchEffect, type Component } from 'vue'
import ReIcon, { hasIcon, parseIcon } from '@/components/ReIcon'

const props = defineProps<{
  icon?: string | Component
  title?: string
}>()

const renderable = computed(() => hasIcon(props.icon))
const glyph = computed(() => (props.title ?? '·').charAt(0).toUpperCase())

// 图标名写错时不要静默退化成首字占位（曾出现 'ep/settings' 应为 'ep/setting'），
// 开发期显式告警，生产期仅回退不报错
watchEffect(() => {
  if (!import.meta.env.DEV || renderable.value) return
  const parsed = parseIcon(props.icon)
  if (parsed.raw) {
    console.warn(`[MenuIcon] 无法渲染图标 "${parsed.raw}"，请对照 docs/design/icon.md 的来源协议`)
  }
})
</script>

<template>
  <ReIcon v-if="renderable" :icon="icon" :size="18" class="menu-icon" />
  <!--
    首字占位不能画成实心块：菜单项选中时底色是主色、文字反白，
    原来的 bg-sidebar-hover（悬浮色令牌）会变成一块近白色，白字压在上面等于隐身。
    这里改成「描边 + 继承文字色」的透明瓦片：深色侧栏、白色侧栏、彩色选中药丸
    三种底色下都靠 currentColor 自适应，永远不会出现白底白字。
  -->
  <span
    v-else
    class="menu-icon menu-icon--fallback inline-flex h-[18px] w-[18px] flex-none items-center justify-center rounded-md border border-current/40 bg-current/10 text-xs font-medium text-inherit"
    >{{ glyph }}</span
  >
</template>
