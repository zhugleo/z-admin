<script setup lang="ts">
/** 关于页：框架定位、技术栈与阶段进度 */
import { Card, Tag } from 'view-ui-plus'

const stack = [
  'Vue 3',
  'Vite',
  'Pinia（setup store）',
  'view-ui-plus',
  'Tailwind 4',
  'TypeScript',
  'pnpm',
  'Vitest',
  'Playwright',
  'VitePress',
]

const stages = [
  { name: 'P1 地基', done: true },
  { name: 'P2 骨架', done: true },
  { name: 'P3 组件', done: true },
  { name: 'P4 质量', done: false },
  { name: 'P5 试点', done: false },
]
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2">
    <Card title="框架定位" :bordered="false">
      <p class="text-sm leading-6 text-text-regular">
        本工程为从零重写的 Vue3 中后台框架（参考上游架构思想，无任何上游代码），
        内置动态权限路由、业务组件库、字典缓存、多标签布局、主题体系与请求层。 当前 Mock
        环境开箱即用，接入真实后端只需关闭 USE_MOCK 并替换接口。
      </p>
    </Card>

    <Card title="阶段进度" :bordered="false">
      <div class="flex flex-wrap gap-2">
        <Tag v-for="stage in stages" :key="stage.name" :color="stage.done ? 'success' : 'default'">
          {{ stage.name }}{{ stage.done ? ' ✓' : '（未开始）' }}
        </Tag>
      </div>
    </Card>

    <Card title="技术栈" :bordered="false" class="md:col-span-2">
      <div class="flex flex-wrap gap-2">
        <Tag v-for="item in stack" :key="item" color="primary">{{ item }}</Tag>
      </div>
    </Card>
  </div>
</template>
