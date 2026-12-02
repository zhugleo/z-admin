<script setup lang="ts">
/**
 * 布局根容器：按 theme store.layout 切换三栏模式。
 * - vertical：左侧深色菜单 + 顶栏（左侧菜单模式）
 * - mix：左侧深色一级窄栏 + 浅色二级栏 + 内容（左侧菜单混合模式）
 * - horizontal：顶部深色菜单 + 内容（顶部菜单模式）
 * 响应式：窄屏自动折叠侧栏并加遮罩。
 */
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useLayout } from './hooks/useLayout'
import { useAppStore } from '@/store/modules/app'
import { useSettingsStore } from '@/store/modules/settings'
import LayNavbar from './components/lay-navbar/index.vue'
import LayPanel from './components/lay-panel/index.vue'
import LayTag from './components/lay-tag/index.vue'
import LayContent from './components/lay-content/index.vue'
import LaySetting from './components/lay-setting/index.vue'
import NavVertical from './components/lay-sidebar/NavVertical.vue'
import NavHorizontal from './components/lay-sidebar/NavHorizontal.vue'
import NavMix from './components/lay-sidebar/NavMix.vue'

defineOptions({ name: 'Layout' })

const appStore = useAppStore()
const settingsStore = useSettingsStore()
const { layout, device, sidebar } = useLayout()

const wrapperRef = ref<HTMLElement | null>(null)

/** 是否显示竖向侧栏（仅 vertical；mix 的双菜单由 NavMix 自管） */
const showVertical = computed(
  () => (layout.value === 'vertical' || layout.value === 'mix') && !settingsStore.hiddenSideBar,
)
/** 是否显示顶栏（vertical / mix；horizontal 的顶栏由 NavHorizontal 自带） */
const showNavbar = computed(
  () => (layout.value === 'vertical' || layout.value === 'mix') && !settingsStore.hiddenSideBar,
)
/** 移动端遮罩：移动端且侧栏展开（仅竖向） */
const showMask = computed(
  () => device.value === 'mobile' && sidebar.value.opened && layout.value.includes('vertical'),
)

function onResize() {
  const width = wrapperRef.value?.clientWidth ?? window.innerWidth
  // 断点取 rules/DESIGN.md §7 的 md（768px），与 Tailwind 默认断点保持一致
  if (width <= 768) {
    appStore.setDevice('mobile')
    appStore.setSidebarOpened(false)
  } else {
    appStore.setDevice('desktop')
    if (!sidebar.value.isClickCollapse) appStore.setSidebarOpened(width > 990)
  }
  appStore.setViewportSize(width, window.innerHeight)
}

// 主题与设置已由 App 根组件统一初始化，布局不再重复应用
onMounted(() => {
  onResize()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <div
    ref="wrapperRef"
    class="layout-wrapper relative flex h-full w-full overflow-hidden bg-bg-page"
    :class="{
      mobile: device === 'mobile',
      'is-horizontal flex-col': layout === 'horizontal',
      'no-fixed-header': !settingsStore.fixedHeader,
    }"
  >
    <div
      v-if="showMask"
      class="layout-mask absolute inset-0 z-[2000] bg-black/30"
      @click="appStore.setSidebarOpened(false)"
    />

    <!-- mix 模式：左侧双菜单（深色一级 + 浅色二级），内容在右 -->
    <NavMix v-if="layout === 'mix'" class="layout-mix-full min-w-0 flex-1">
      <LayNavbar v-if="showNavbar" />
      <LayTag />
      <LayContent />
    </NavMix>

    <!-- horizontal 模式：顶部横向菜单 -->
    <template v-else-if="layout === 'horizontal'">
      <NavHorizontal class="layout-horizontal w-full flex-none" />
      <div class="layout-main flex w-full min-h-0 min-w-0 flex-1 flex-col">
        <LayTag />
        <LayContent />
      </div>
    </template>

    <!-- vertical 模式：左侧竖向侧栏 + 顶栏 -->
    <template v-else>
      <NavVertical v-if="showVertical" class="layout-vertical" />
      <div class="layout-main flex h-full min-w-0 flex-1 flex-col">
        <LayNavbar v-if="showNavbar" />
        <LayPanel v-else />
        <LayTag />
        <LayContent />
      </div>
    </template>

    <LaySetting />
  </div>
</template>

<style scoped>
/* 布局骨架（flex / 高度 / 遮罩）已由模板上的 Tailwind 工具类承载。
   下面只保留三类必须留在 CSS 的东西：
   1) 穿透子组件内部结构的 :deep 规则；
   2) 「关闭固定页头」整组状态样式（sticky + 滚动容器上移，需压过工具类）；
   3) 横向模式下 .layout-main 的尺寸覆盖（多属性联动，用工具类会互相打架）。 */

:deep(.lay-content) {
  flex: 1;
  min-height: 0;
}

/* 关闭「固定页头」：滚动容器由内容区上移到布局根，页头随页面一起滚走。
   侧栏改成 sticky，避免跟着内容滚出视口；移动端抽屉本身是 fixed，不受影响。 */
.layout-wrapper.no-fixed-header {
  overflow-x: hidden;
  overflow-y: auto;
}
.layout-wrapper.no-fixed-header .layout-main {
  height: auto;
  min-height: 100%;
}
.layout-wrapper.no-fixed-header :deep(.lay-content) {
  flex: 0 0 auto;
  height: auto;
  overflow: visible;
}
.layout-wrapper.no-fixed-header:not(.mobile) :deep(.sidebar-container),
.layout-wrapper.no-fixed-header:not(.mobile) :deep(.mix-primary),
.layout-wrapper.no-fixed-header:not(.mobile) :deep(.mix-secondary:not(.is-floating)) {
  position: sticky;
  top: 0;
  align-self: flex-start;

  /* zoom 下 vh 不补偿，按字号比例放大后渲染高度才等于视口高度 */
  height: calc(100vh / var(--admin-font-zoom, 1));
}

/* mix 的双菜单嵌在自己一层 flex 行容器里：取消父级 stretch 并让容器随内容增高，
   否则 sticky 会被压在 100vh 高的父盒内失效 */
.layout-wrapper.no-fixed-header :deep(.mix-layout) {
  align-self: flex-start;
  height: auto;
  min-height: calc(100vh / var(--admin-font-zoom, 1));
}
</style>
