<script setup lang="ts">
/** 全屏切换按钮（复用 useNav 收敛的逻辑） */
import ReIcon from '@/components/ReIcon'
import { useNav } from '@/layout/hooks/useNav'

defineOptions({ name: 'SidebarFullScreen' })

const { isFullscreen, toggle } = useNav()
</script>

<template>
  <button
    type="button"
    class="fullscreen-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-inherit hover:bg-bg-hover"
    :title="isFullscreen ? '退出全屏' : '全屏'"
    @click="toggle()"
  >
    <ReIcon icon="local/fullscreen" :size="18" />
  </button>
</template>
