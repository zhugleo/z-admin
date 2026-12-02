<script setup lang="ts">
/** 500：服务端内部错误 */
import ErrorPage from './components/ErrorPage.vue'
</script>

<template>
  <ErrorPage code="500" title="服务器出错了" description="抱歉，服务器开小差了，请稍后再试。" />
</template>
