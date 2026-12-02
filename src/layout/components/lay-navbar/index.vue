<script setup lang="ts">
/** 顶栏（vertical/mix 模式）：折叠按钮、面包屑、全屏、用户菜单、搜索入口 */
import { computed, watch } from 'vue'
import { useNav } from '@/layout/hooks/useNav'
import SettingButton from './SettingButton.vue'
import UserMenu from './UserMenu.vue'
import LaySearch from '../lay-search/index.vue'
import LayNotice from '../lay-notice/index.vue'
import SidebarFullScreen from '../lay-sidebar/components/SidebarFullScreen.vue'
import CollapseButton from '../lay-sidebar/components/CollapseButton.vue'

defineOptions({ name: 'LayNavbar' })

const { route, layout, sidebar, device, toggleSideBar, changeTitle } = useNav()

/** 面包屑：由 matched 中带 title 的路由派生（布局只读 meta） */
const breadcrumbs = computed(() =>
  route.matched
    .filter(r => r.meta?.title)
    .map(r => ({ path: r.path, title: String(r.meta.title) })),
)

watch(
  () => route.meta,
  meta => changeTitle(meta),
  { immediate: true },
)
</script>

<template>
  <header
    class="lay-navbar relative z-10 flex h-14 items-center justify-between bg-bg-container px-4 shadow-header"
  >
    <div class="lay-navbar__left flex items-center gap-2">
      <!-- 左侧菜单混合模式的折叠由二级栏固定图标接管，页头不再放收缩按钮 -->
      <CollapseButton
        v-if="layout !== 'mix'"
        :collapse="!sidebar.opened"
        @toggle-click="toggleSideBar"
      />
      <nav
        class="lay-breadcrumb flex items-center text-sm leading-normal text-text-regular"
        aria-label="面包屑"
      >
        <template v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
          <span v-if="index > 0" class="lay-breadcrumb__sep mx-1.5 text-text-placeholder">/</span>
          <span class="lay-breadcrumb__item last:text-text-primary">{{ crumb.title }}</span>
        </template>
      </nav>
    </div>
    <div class="lay-navbar__right flex items-center gap-2">
      <LaySearch />
      <LayNotice />
      <!-- 全屏是次要入口，窄屏隐藏：子组件根节点自带 scoped display，
           Tailwind 的 hidden 会被它按同权重源码顺序压掉，故窄屏规则仍写在下方媒体查询里 -->
      <SidebarFullScreen class="lay-navbar__fullscreen" />
      <SettingButton class="lay-navbar__setting" />
      <UserMenu :show-name="device !== 'mobile'" />
    </div>
  </header>
</template>

<style scoped>
/* 顶栏骨架与排版已由模板上的 Tailwind 工具类承载。
   仅保留窄屏隐藏规则：被隐藏的三个节点里，两个是子组件根节点（自身 scoped 样式
   声明了 display），工具类压不过它们，必须用同权重且靠后的规则。 */

/* 窄屏（< md=768）：隐藏面包屑、全屏与设置入口，
   只留汉堡、搜索、通知、头像，顶栏不再被挤成多行（rules/DESIGN.md §3.2）。
   用户名由 UserMenu 的 show-name 按 device 收起，避免 scoped 样式穿不透子组件。 */
@media (width < 768px) {
  .lay-breadcrumb,
  .lay-navbar__fullscreen,
  .lay-navbar__setting {
    display: none;
  }
}
</style>
