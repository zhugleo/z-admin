<script setup lang="ts">
// 根组件：仅承载路由出口（登录页与布局外壳内各自处理页面结构）
//
// 主题与设置在根组件初始化（rules/DESIGN.md §6：不允许局部未切换）：
// 登录页 / 错误页渲染在 Layout 之外，若只在 Layout 里初始化 html.dark、data-theme 与字号，
// 这些页面会以亮色、默认字号闪一下。App 的 setup 早于任何路由组件渲染，且 pinia 已安装。
import { useDataThemeChange } from '@/layout/hooks/useDataThemeChange'
import { useSettings } from '@/layout/hooks/useSettings'

useDataThemeChange().initTheme()
useSettings().initSettings()
</script>

<template>
  <router-view />
</template>
