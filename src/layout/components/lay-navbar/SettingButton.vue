<script setup lang="ts">
/** 头部系统设置入口：齿轮图标按钮，vertical / horizontal 两种顶栏共用 */
import ReIcon from '@/components/ReIcon'
import { useSettingEvent } from './event'

defineOptions({ name: 'SettingButton' })

const { openSetting } = useSettingEvent()
</script>

<template>
  <button
    type="button"
    class="header-setting-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-inherit hover:bg-[color-mix(in_srgb,currentcolor_12%,transparent)]"
    aria-label="系统设置"
    title="系统设置"
    @click="openSetting"
  >
    <!-- 图标统一走 ReIcon（内置 24 视口 stroke 集），与搜索/通知/全屏保持同尺寸同线宽 -->
    <ReIcon icon="local/setting" :size="18" />
  </button>
</template>
