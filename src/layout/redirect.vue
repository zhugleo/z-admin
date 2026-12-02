<script setup lang="ts">
/** 重定向中转页：读取 path 参数并替换当前路由，常用于外链/菜单跳转中转 */
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

defineOptions({ name: 'Redirect' })

const route = useRoute()
const router = useRouter()

onMounted(() => {
  const raw = route.params.path
  const target = Array.isArray(raw) ? raw.join('/') : typeof raw === 'string' ? raw : '/'
  const path = target.startsWith('/') ? target : `/${target}`
  void router.replace({ path, query: route.query })
})
</script>

<template>
  <div />
</template>
