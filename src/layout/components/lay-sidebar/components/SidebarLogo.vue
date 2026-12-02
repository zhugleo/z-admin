<script setup lang="ts">
/** 侧栏 Logo：标题取自 settings store，点击回首页 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/store/modules/settings'
import SystemLogo from '@/components/SystemLogo'

defineOptions({ name: 'SidebarLogo' })

defineProps<{ collapse?: boolean }>()

const router = useRouter()
const settingsStore = useSettingsStore()
const { title } = storeToRefs(settingsStore)
const displayTitle = computed(() => title.value || 'z-admin')

function goHome() {
  void router.push('/')
}
</script>

<template>
  <div
    class="sidebar-logo flex h-14 cursor-pointer items-center gap-2.5 overflow-hidden bg-sidebar-logo-bg px-4 text-sidebar-logo-text"
    :class="{ 'is-collapse': collapse }"
    @click="goHome"
  >
    <SystemLogo :size="24" />
    <span
      v-if="!collapse"
      class="sidebar-logo__title whitespace-nowrap text-[15px] font-semibold"
      >{{ displayTitle }}</span
    >
  </div>
</template>
