<script setup lang="ts">
/** 折叠按钮：侧栏展开/收起的唯一触发器，放在页头左侧（横向布局放在自身顶栏内） */
import ReIcon from '@/components/ReIcon'

defineOptions({ name: 'CollapseButton' })

defineProps<{ collapse?: boolean }>()
const emit = defineEmits<{ toggleClick: [] }>()
</script>

<template>
  <button
    type="button"
    class="collapse-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-inherit transition-colors duration-200 hover:bg-[color-mix(in_srgb,currentcolor_12%,transparent)]"
    :title="collapse ? '展开侧栏' : '收起侧栏'"
    @click="emit('toggleClick')"
  >
    <ReIcon :icon="collapse ? 'local/chevron-right' : 'local/chevron-left'" :size="18" />
  </button>
</template>
