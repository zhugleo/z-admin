<script setup lang="ts">
/**
 * 账号头像：有头像地址时展示图片，加载失败或地址为空时回退为文字头像。
 * 文字头像按用户名生成稳定底色与首字，避免同一账号每次刷新换色。
 */
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    avatar?: string
    name?: string
    size?: number
  }>(),
  { avatar: '', name: '', size: 26 },
)

const PALETTE = ['#4080ff', '#00a870', '#ed7b2f', '#7e4fd8', '#0594a6', '#d5496b']

const imageFailed = ref(false)
watch(
  () => props.avatar,
  () => {
    imageFailed.value = false
  },
)

const showImage = computed(() => Boolean(props.avatar) && !imageFailed.value)
const glyph = computed(() => (props.name?.trim() || '?').charAt(0).toUpperCase())
const background = computed(() => {
  const sum = [...(props.name ?? '')].reduce((acc, char) => acc + (char.codePointAt(0) ?? 0), 0)
  return PALETTE[sum % PALETTE.length] ?? PALETTE[0]
})
const sizeStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.max(11, Math.round(props.size * 0.42))}px`,
}))
</script>

<template>
  <img
    v-if="showImage"
    :src="avatar"
    class="user-avatar user-avatar--image inline-flex flex-none items-center justify-center rounded-full object-cover align-middle"
    :style="sizeStyle"
    alt="用户头像"
    @error="imageFailed = true"
  />
  <span
    v-else
    class="user-avatar user-avatar--text inline-flex flex-none items-center justify-center rounded-full object-cover align-middle text-white font-semibold leading-none select-none"
    :style="{ ...sizeStyle, backgroundColor: background }"
    :aria-label="`${name || '用户'}的文字头像`"
  >
    {{ glyph }}
  </span>
</template>
