<script setup lang="ts">
/** 404：页面不存在（含全匹配兜底路由 PageNotFound） */
import ErrorPage from './components/ErrorPage.vue'
</script>

<template>
  <ErrorPage code="404" title="页面不存在" description="抱歉，你访问的页面不存在或已被移除。" />
</template>
