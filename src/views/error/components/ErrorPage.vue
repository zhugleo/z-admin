<script setup lang="ts">
/**
 * 错误页共用骨架：大号状态码 + 文案 + 操作按钮，供 403 / 404 / 500 页复用。
 */
import { useRouter } from 'vue-router'
import { Button } from 'view-ui-plus'

defineProps<{
  /** 状态码（403 / 404 / 500） */
  code: string
  /** 标题文案 */
  title: string
  /** 描述文案 */
  description: string
}>()

const router = useRouter()

function goBack(): void {
  router.back()
}

function goHome(): void {
  router.replace('/welcome')
}
</script>

<template>
  <!-- 错误页渲染在布局内容区内，高度取内容区而非视口，避免撑出滚动条 -->
  <div class="flex min-h-full w-full flex-col items-center justify-center py-16">
    <div class="error-code">{{ code }}</div>
    <h2 class="mt-4 text-xl font-medium text-text-primary">{{ title }}</h2>
    <p class="mt-2 text-sm text-text-secondary">{{ description }}</p>
    <div class="mt-8 flex gap-3">
      <Button @click="goBack">返回上一页</Button>
      <Button type="primary" @click="goHome">回首页</Button>
    </div>
  </div>
</template>

<style scoped>
.error-code {
  font-size: 120px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 4px;
  background: linear-gradient(120deg, var(--color-primary), var(--color-success));
  -webkit-background-clip: text; /* stylelint-disable-line property-no-vendor-prefix -- 渐变文字需兼容 Safari */
  background-clip: text;
  color: transparent;
  user-select: none;
}
</style>
