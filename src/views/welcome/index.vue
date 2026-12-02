<script setup lang="ts">
/**
 * 首页（Welcome）：登录后落地页，展示框架概览与常用入口。
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Button, Card, Tag } from 'view-ui-plus'
import { useUserStore } from '@/store/modules/user'

const router = useRouter()
const userStore = useUserStore()

const nickname = computed(() => userStore.nickname || userStore.username || '访客')

const features = [
  { title: '动态权限路由', desc: '后端下发路由表，roles / auths 双层校验' },
  { title: 'ProTable / ProForm', desc: 'schema 驱动的列表与表单，一次声明全部能力' },
  { title: '字典缓存', desc: 'DictSelect 按版本号缓存，同字典只请求一次' },
  { title: '多标签页签', desc: 'lay-tag 多页签 + keepAlive 页面缓存' },
  { title: '主题体系', desc: '亮暗模式 + 主色令牌，Tailwind4 CSS 变量驱动' },
  { title: '请求层', desc: 'HttpClient 拦截器 + 401 无感刷新' },
]

const quickLinks = [
  { path: '/system/user', label: '用户管理' },
  { path: '/demo/pro-table', label: '表格示例' },
  { path: '/demo/pro-form', label: '表单示例' },
  { path: '/permission', label: '权限示例' },
]

function go(path: string): void {
  router.push(path)
}
</script>

<template>
  <div class="grid gap-4 md:grid-cols-3">
    <Card :bordered="false" class="md:col-span-3">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-lg font-medium">你好，{{ nickname }}</span>
        <Tag color="success">Mock 环境运行中</Tag>
      </div>
      <p class="mt-2 text-sm text-text-secondary">
        这是一个从零重写的 Vue3 中后台框架：动态权限路由、业务组件、主题与质量基建已就位，
        从下方入口开始体验各模块能力。
      </p>
      <div class="mt-4 flex flex-wrap gap-2">
        <Button
          v-for="link in quickLinks"
          :key="link.path"
          type="primary"
          ghost
          size="small"
          @click="go(link.path)"
        >
          {{ link.label }}
        </Button>
      </div>
    </Card>

    <Card v-for="item in features" :key="item.title" :bordered="false">
      <p class="font-medium">{{ item.title }}</p>
      <p class="mt-2 text-xs text-text-secondary">{{ item.desc }}</p>
    </Card>
  </div>
</template>
