<script setup lang="ts">
/**
 * 重定向中转页：刷新当前标签页用（/redirect/:path(.*)）。
 * 挂载后立即替换到目标路径；目标为空时回首页。
 */
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

onMounted(() => {
  const { params, query } = route
  const raw = params.path
  const path = Array.isArray(raw) ? raw.join('/') : (raw ?? '')
  const target = path ? `/${path}` : '/'
  router.replace({ path: target, query }).catch(() => router.replace('/'))
})
</script>

<template>
  <div class="flex min-h-[300px] items-center justify-center text-sm text-text-secondary">
    正在跳转…
  </div>
</template>
