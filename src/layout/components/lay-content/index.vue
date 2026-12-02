<script setup lang="ts">
/**
 * 内容出口：router-view + KeepAlive + Transition。
 * 缓存名单来自 permission store.cachePageList（由权限层/useTag 维护，布局只读）。
 * frameSrc 路由渲染 iframe；keepAlive 由 meta 决定（仅二级路由生效，vue-router 限制）。
 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { usePermissionStore } from '@/store/modules/permission'
import LayFrame from '../lay-frame/index.vue'

defineOptions({ name: 'LayContent' })

const permissionStore = usePermissionStore()
const { cachePageList } = storeToRefs(permissionStore)

/** KeepAlive include 名单由权限层维护的缓存列表提供 */
const keepAliveInclude = computed(() => cachePageList.value)
</script>

<template>
  <section class="lay-content box-border h-full w-full overflow-auto bg-bg-page p-4">
    <router-view v-slot="{ Component, route }">
      <LayFrame v-if="route.meta.frameSrc" :key="route.path" />
      <Transition v-else name="lay-fade" mode="out-in" appear>
        <KeepAlive :include="keepAliveInclude">
          <component :is="Component" :key="route.path" />
        </KeepAlive>
      </Transition>
    </router-view>
  </section>
</template>

<style scoped>
/* 布局与视觉走 Tailwind 工具类（见模板）。
   仅保留页面切换动效：Transition 的过渡类名由 Vue 生成，无法用工具类表达。 */

/* 页面切换动效：rules/DESIGN.md §2.6 fade 0.3s */
.lay-fade-enter-active,
.lay-fade-leave-active {
  transition: opacity 0.3s ease;
}
.lay-fade-enter-from,
.lay-fade-leave-to {
  opacity: 0;
}
</style>
