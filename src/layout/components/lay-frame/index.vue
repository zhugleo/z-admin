<script setup lang="ts">
/** 外链容器：meta.frameSrc 存在时渲染 iframe，替代普通组件页 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

defineOptions({ name: 'LayFrame' })

const route = useRoute()
const loading = ref(true)
const frameSrc = computed(() => {
  const src = route.meta.frameSrc
  return typeof src === 'string' ? src : ''
})

watch(frameSrc, () => (loading.value = true), { immediate: true })
</script>

<template>
  <div class="lay-frame relative h-full w-full">
    <div
      v-if="loading && frameSrc"
      class="lay-frame-tip flex h-full items-center justify-center text-sm text-text-secondary"
    >
      加载中…
    </div>
    <iframe
      v-if="frameSrc"
      :key="frameSrc"
      :src="frameSrc"
      class="lay-frame-iframe h-full w-full border-0"
      frameborder="0"
      @load="loading = false"
    />
    <div
      v-else
      class="lay-frame-tip flex h-full items-center justify-center text-sm text-text-secondary"
    >
      未配置外链地址（meta.frameSrc）
    </div>
  </div>
</template>
