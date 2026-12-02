<script setup lang="ts">
/** 顶栏右侧工具集合：搜索 / 全屏 / 设置入口的聚合面板 */
import LaySearch from '../lay-search/index.vue'
import SidebarFullScreen from '../lay-sidebar/components/SidebarFullScreen.vue'
import { useSettingEvent } from '../lay-navbar/event'

defineOptions({ name: 'LayPanel' })

const { openSetting } = useSettingEvent()
</script>

<template>
  <div class="lay-panel flex items-center gap-1.5">
    <LaySearch />
    <SidebarFullScreen />
    <button
      type="button"
      class="lay-panel__btn h-9 cursor-pointer rounded-md border-0 bg-transparent px-2 text-[13px] text-inherit hover:bg-bg-hover"
      title="系统设置"
      @click="openSetting"
    >
      设置
    </button>
  </div>
</template>
