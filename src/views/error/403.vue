<script setup lang="ts">
/** 403：已登录但无访问权限（守卫角色校验拦截后跳转此页） */
import ErrorPage from './components/ErrorPage.vue'
</script>

<template>
  <ErrorPage
    code="403"
    title="没有访问权限"
    description="抱歉，你当前的角色无权访问该页面，请联系管理员开通。"
  />
</template>
