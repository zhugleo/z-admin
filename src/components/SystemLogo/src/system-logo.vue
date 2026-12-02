<script setup lang="ts">
/**
 * 系统 Logo：全站品牌标记的唯一实现。
 *
 * 默认渲染 ReIcon 内置的 Z 徽章（src/components/ReIcon/svg/z-badge.svg），
 * 图形颜色直接消费主题语义变量：
 * - 圆底：--admin-sidebar-logo-bg（亮暗切换时由主题 hook 重写）
 * - Z 主体：currentColor，由 text-sidebar-logo-text 提供
 * - 暖色光边：--admin-logo-glow，缺省回退到品牌琥珀色
 * 图形走 ReIcon 的内联渲染而不是 <img>：外部 SVG 继承不到页面 CSS 变量。
 * 传入 src 时改为图片，图片加载失败自动回退到同一枚 SVG。
 */
import { computed, ref, watch } from 'vue'
import ReIcon from '@/components/ReIcon'

const props = withDefaults(
  defineProps<{
    /** 图片地址；为空时使用内置 SVG 徽章 */
    src?: string
    /** 边长（px），宽高相等 */
    size?: number
  }>(),
  { src: '', size: 24 },
)

const imageFailed = ref(false)

watch(
  () => props.src,
  () => {
    imageFailed.value = false
  },
)

const showImage = computed(() => Boolean(props.src) && !imageFailed.value)
const rootStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))
</script>

<template>
  <span
    class="system-logo inline-flex flex-none items-center justify-center text-sidebar-logo-text"
    :style="rootStyle"
    role="img"
    aria-label="z-admin"
  >
    <img
      v-if="showImage"
      :src="src"
      class="h-full w-full object-contain"
      alt="z-admin"
      @error="imageFailed = true"
    />
    <ReIcon v-else icon="local/z-badge" :size="size" class="system-logo__mark" />
  </span>
</template>
