<script setup lang="ts">
/**
 * 多级路由示例的三级页面：只展示命中的路由信息，用来验证
 * 菜单递归渲染 + 路由拍平后完整绝对路径能否正确命中。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineOptions({ name: 'RouteDemo' })

const route = useRoute()
const path = computed(() => route.path)
const name = computed(() => String(route.name ?? '-'))
const title = computed(() => String(route.meta.title ?? '-'))
</script>

<template>
  <div class="route-demo max-w-[640px] rounded-lg border border-border-light bg-bg-container p-5">
    <h2 class="mb-2 text-lg text-text-primary">三级页面命中</h2>
    <p class="mb-4 text-[13px] text-text-secondary">
      菜单层级：组件示例 / 多级路由 / 二级菜单 / 三级页面。下方信息取自当前路由。
    </p>
    <dl class="m-0 grid grid-cols-[96px_1fr] gap-x-3 gap-y-2 text-[13px]">
      <dt class="text-text-secondary">path</dt>
      <dd class="m-0 font-mono text-text-primary">{{ path }}</dd>
      <dt class="text-text-secondary">name</dt>
      <dd class="m-0 font-mono text-text-primary">{{ name }}</dd>
      <dt class="text-text-secondary">meta.title</dt>
      <dd class="m-0 font-mono text-text-primary">{{ title }}</dd>
    </dl>
  </div>
</template>
