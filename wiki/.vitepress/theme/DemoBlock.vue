<script setup lang="ts">
/** 示例容器：包裹组件文档页中的可运行示例与代码，提供标题栏。 */
defineProps<{ title?: string }>()
</script>

<template>
  <div class="demo-block">
    <div v-if="title || $slots.title" class="demo-block__title">
      <slot name="title">{{ title ?? '示例' }}</slot>
    </div>
    <div class="demo-block__body"><slot /></div>
  </div>
</template>

<style scoped>
.demo-block {
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
}
.demo-block__title {
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  border-bottom: 1px solid var(--vp-c-divider);
}
.demo-block__body {
  padding: 16px;
}
</style>
