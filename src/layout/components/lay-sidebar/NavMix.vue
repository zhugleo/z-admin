<script setup lang="ts">
/**
 * 左侧双菜单（mix 模式）：深色窄栏渲染一级菜单，浅色栏渲染当前一级的二级菜单。
 * - 二级栏只在当前一级确有可选的二级项时出现；
 * - 默认固定（占位）；取消固定后悬浮，点击一级菜单才展开，失焦/选中后收起；
 * - 点一级只切二级栏内容、不预选页面；只有该一级没有二级项时才直接跳转；
 * - 展开收起走宽度过渡，内容固定 200px 被裁切，视觉上是从左向右拉开、从右向左收拢；
 * - 深链刷新能从 route 推回一级。
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Menu, MenuItem } from 'view-ui-plus'
import { useEventListener } from '@vueuse/core'
import { useNav } from '@/layout/hooks/useNav'
import { onMenuReveal, revealMenuPath } from '@/layout/hooks/useMenuReveal'
import { useSettingsStore } from '@/store/modules/settings'
import { clampWidth } from '@/layout/hooks/useSettings'
import ReIcon from '@/components/ReIcon'
import MenuIcon from './components/MenuIcon.vue'
import SidebarLogo from './components/SidebarLogo.vue'
import SidebarItem from './components/SidebarItem.vue'
import type { RouteVO } from '@/types/api'

defineOptions({ name: 'NavMix' })

const { router, route, device, defaultActive, wholeMenus, getTopPath, getMenuAncestors } = useNav()
const settingsStore = useSettingsStore()
const primaryWrapRef = ref<HTMLElement | null>(null)
const secondaryMenuRef = ref<HTMLElement | null>(null)
const { showLogo, collapseShowText, mixSecondaryPinned, mixSecondaryWidth } =
  storeToRefs(settingsStore)

const isMobile = computed(() => device.value === 'mobile')
/** 一级栏永远是窄栏：默认只显示图标，设置开启后才补文字 */
const showPrimaryText = computed(() => collapseShowText.value)
const primaryWidth = '64px'

/**
 * 二级栏默认固定占位；取消固定后悬浮，由一级菜单点击唤起。
 * 固定状态与宽度都存 settings store（已持久化），刷新后保持用户上次的形态。
 */
const pinned = mixSecondaryPinned
const floatingOpen = ref(false)

/** 拖拽中先用本地宽度，松手才写回 store（避免每帧都触发 localStorage 回写） */
const draggingWidth = ref<number | null>(null)
const panelWidth = computed(() => draggingWidth.value ?? mixSecondaryWidth.value)
const panelWidthStyle = computed(() => `${panelWidth.value}px`)

function visibleChildren(item?: RouteVO): RouteVO[] {
  return (item?.children ?? []).filter(child => child.meta?.showLink !== false)
}

function joinPath(base: string, path: string): string {
  return path.startsWith('/') ? path : `${base.replace(/\/$/, '')}/${path}`
}

/** 一级菜单的落点：沿可见子项一路找到第一个叶子 */
function firstLeafPath(item: RouteVO): string {
  const children = visibleChildren(item)
  return children.length ? joinPath(item.path, firstLeafPath(children[0])) : item.path
}

/** 命中一级时取路径最长的项，避免根级 '/' 把所有路由都归到首页 */
const activeTop = ref('')
watch(
  () => [route.path, wholeMenus.value] as const,
  () => {
    const top = [...wholeMenus.value]
      .sort((a, b) => b.path.length - a.path.length)
      .find(
        item =>
          item.path === route.path || item.path === '/' || route.path.startsWith(`${item.path}/`),
      )
    if (top) activeTop.value = top.path
  },
  { immediate: true },
)

const activeMenu = computed(() => wholeMenus.value.find(item => item.path === activeTop.value))
const secondaryTitle = computed(() => activeMenu.value?.meta?.title ?? '菜单')
const subMenus = computed(() => visibleChildren(activeMenu.value))
/** 二级栏内需要展开的父级；一级自身由窄栏负责，不传进二级 Menu */
const secondaryOpenedNames = computed(() =>
  getMenuAncestors(defaultActive.value).filter(path => path.startsWith(`${activeTop.value}/`)),
)

/**
 * 是否有必要展示二级栏：
 * - 无子项：一级本身就是页面，不展示；
 * - 仅一个叶子子项：二级栏只有唯一选项，等价于一级直达，也不展示。
 */
function hasSecondaryOf(item?: RouteVO): boolean {
  const list = visibleChildren(item)
  if (list.length === 0) return false
  return !(list.length === 1 && visibleChildren(list[0]).length === 0)
}
const hasSecondary = computed(() => hasSecondaryOf(activeMenu.value))

/** 固定时常驻；悬浮时必须点击一级菜单才展开 */
const secondaryShown = computed(() => hasSecondary.value && (pinned.value || floatingOpen.value))

/**
 * 一级菜单点击：只切换二级栏内容并把面板展开，不预选、不跳转，
 * 具体页面等用户在二级栏里点。只有该一级本身没有二级栏时才直接落到页面。
 */
function onPrimaryClick(item: RouteVO): void {
  activeTop.value = item.path
  if (hasSecondaryOf(item)) {
    if (!pinned.value) floatingOpen.value = true
    return
  }
  void router.push(firstLeafPath(item))
}

/** 悬浮态下选中二级项后收起，避免一直盖住内容 */
function onSecondarySelect(): void {
  if (!pinned.value) floatingOpen.value = false
}

/**
 * 悬浮态的"失焦"收起：鼠标移出双菜单区域就缩回。
 * 留 180ms 缓冲，避免从一级栏挪到二级栏的瞬间被误关（两者相邻，正常不会触发）。
 */
let blurTimer: number | undefined
function scheduleBlurClose(): void {
  if (pinned.value) return
  window.clearTimeout(blurTimer)
  blurTimer = window.setTimeout(() => {
    floatingOpen.value = false
  }, 180)
}
function cancelBlurClose(): void {
  window.clearTimeout(blurTimer)
}
onBeforeUnmount(() => {
  window.clearTimeout(blurTimer)
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
})

function togglePin(): void {
  pinned.value = !pinned.value
  floatingOpen.value = !pinned.value
}

/** 拖右侧边缘调宽：pointerdown 起手，move 期间只改本地值，up 才落库 */
let resizeStartX = 0
let resizeStartWidth = 0
function onResizeMove(event: PointerEvent): void {
  draggingWidth.value = clampWidth(resizeStartWidth + event.clientX - resizeStartX)
}
function stopResize(): void {
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
  if (draggingWidth.value !== null) mixSecondaryWidth.value = draggingWidth.value
  draggingWidth.value = null
}
function startResize(event: PointerEvent): void {
  resizeStartX = event.clientX
  resizeStartWidth = panelWidth.value
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', stopResize)
}
/** 双击恢复设计默认宽度 */
function resetWidth(): void {
  draggingWidth.value = null
  mixSecondaryWidth.value = 200
}

// 失焦收起：点到双菜单区域之外、或按 Esc
// 注意不能拿 .mix-layout 判断：它连内容区一起包住，等于"点哪都算区内"，面板永远关不掉
useEventListener(document, 'pointerdown', event => {
  if (pinned.value || !floatingOpen.value) return
  const target = event.target
  if (!(target instanceof Element) || !target.closest('.mix-primary, .mix-secondary')) {
    floatingOpen.value = false
  }
})
useEventListener(document, 'keydown', event => {
  if (event.key === 'Escape') floatingOpen.value = false
})
// 悬浮态展开后由 pointerdown / Esc / 选中二级项负责收起。
// 不要在这里监听 hasSecondary 去重置：切换一级菜单时 activeTop 与菜单数据不同步，
// 中间态会让 hasSecondary 短暂为 false，把刚点开的悬浮栏立刻收掉（表现为点了没反应）。

/**
 * Menu 只在 active-name 值变化时重算高亮，重挂载（一级切换、文字显隐）后会丢高亮，
 * 两个 Menu 都要在 nextTick 后补一次 updateActiveName（同 NavVertical）。
 */
const primaryRef = ref<{ updateActiveName?: () => void } | null>(null)
const secondaryRef = ref<{
  updateActiveName?: () => void
  updateOpened?: () => void
} | null>(null)
watch(
  [
    activeTop,
    defaultActive,
    () => wholeMenus.value.length,
    () => subMenus.value.length,
    () => secondaryOpenedNames.value.join('/'),
    showPrimaryText,
  ],
  () => {
    void nextTick(() => {
      primaryRef.value?.updateActiveName?.()
      secondaryRef.value?.updateActiveName?.()
      // open-names 的 watcher 只赋值，必须手动重算，否则多层路由仍是收起的
      secondaryRef.value?.updateOpened?.()
    })
  },
  { immediate: true },
)

function scrollSecondary(path: string): void {
  void nextTick(() => {
    secondaryRef.value?.updateActiveName?.()
    secondaryRef.value?.updateOpened?.()
    revealMenuPath(secondaryMenuRef.value, path, 'y')
  })
}

/** 二级栏从隐藏变为可见（悬浮点开或切回固定）后，再把当前路由滚进可视区 */
watch(secondaryShown, shown => {
  if (shown && !isMobile.value) scrollSecondary(defaultActive.value)
})

/**
 * 标签定位：固定双栏时两级都滚；悬浮态点标签只滚一级，
 * 二级等用户点开面板后由上面的 watcher 定位，不主动弹面板。
 */
onMenuReveal(path => {
  if (isMobile.value) return
  primaryRef.value?.updateActiveName?.()
  revealMenuPath(primaryWrapRef.value, getTopPath(path), 'y')
  // 面板当前可见就顺手定位（固定态常驻；悬浮态此时说明用户已经点开）
  if (secondaryShown.value) scrollSecondary(path)
})
</script>

<template>
  <div
    class="mix-layout relative flex h-full w-full"
    :class="{ 'is-mobile': isMobile }"
    :style="{ '--mix-secondary-w': panelWidthStyle }"
  >
    <!-- 一级：深色窄栏；点击才唤起二级栏，不做 hover 展开 -->
    <aside
      ref="primaryWrapRef"
      class="mix-primary relative z-[11] h-full w-16 flex-none overflow-x-hidden overflow-y-auto bg-bg-sidebar text-sidebar-text shadow-sider"
      @mouseenter="cancelBlurClose"
      @mouseleave="scheduleBlurClose"
    >
      <SidebarLogo v-if="showLogo" collapse />
      <div v-else class="mix-primary__blank h-14" />
      <div class="mix-primary__menu py-1.5">
        <Menu
          ref="primaryRef"
          mode="vertical"
          theme="dark"
          :active-name="activeTop"
          :width="primaryWidth"
        >
          <MenuItem
            v-for="top in wholeMenus"
            :key="top.path"
            :name="top.path"
            :data-menu-path="top.path"
            @click="onPrimaryClick(top)"
          >
            <MenuIcon :icon="top.meta?.icon" :title="top.meta?.title" />
            <span
              v-if="showPrimaryText"
              class="mix-primary__label mt-1 block w-full overflow-hidden text-[10px] text-ellipsis whitespace-nowrap"
            >
              {{ top.meta?.title }}
            </span>
          </MenuItem>
        </Menu>
      </div>
    </aside>

    <!-- 二级：浅色菜单列；展开/收起是宽度过渡，内容定宽后被裁切 -->
    <Transition name="mix-collapse">
      <aside
        v-if="secondaryShown && !isMobile"
        class="mix-secondary relative z-10 h-full flex-none overflow-hidden bg-bg-container shadow-[inset_-1px_0_0_var(--color-border-light)]"
        :class="{ 'is-floating': !pinned }"
        @mouseenter="cancelBlurClose"
        @mouseleave="scheduleBlurClose"
      >
        <div class="mix-secondary__inner flex h-full flex-col">
          <div
            class="mix-secondary__head relative flex h-14 flex-none items-center pr-[52px] pl-4 text-sm font-semibold text-text-primary shadow-header"
          >
            <span class="mix-secondary__title overflow-hidden text-ellipsis whitespace-nowrap">{{
              secondaryTitle
            }}</span>
            <button
              type="button"
              class="mix-secondary__pin absolute top-1/2 right-2.5 inline-flex h-[30px] w-[30px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0"
              :class="
                pinned
                  ? 'is-pinned bg-primary-light text-primary'
                  : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-primary'
              "
              :title="pinned ? '取消固定' : '固定'"
              @click.stop="togglePin"
            >
              <ReIcon icon="local/pin" :size="16" />
            </button>
          </div>
          <div
            ref="secondaryMenuRef"
            class="mix-secondary__menu min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
            @click="onSecondarySelect"
          >
            <Menu
              ref="secondaryRef"
              mode="vertical"
              theme="light"
              :active-name="defaultActive"
              :open-names="secondaryOpenedNames"
              :width="panelWidthStyle"
            >
              <SidebarItem
                v-for="sub in subMenus"
                :key="sub.path"
                :item="sub"
                :base-path="activeTop"
                :collapsed="false"
              />
            </Menu>
          </div>
          <div
            class="mix-secondary__resizer absolute top-0 right-0 z-[2] h-full w-1.5 cursor-col-resize bg-transparent hover:bg-[color-mix(in_srgb,var(--color-primary)_40%,transparent)]"
            title="拖动调整宽度，双击恢复默认"
            @pointerdown.stop.prevent="startResize"
            @dblclick.stop="resetWidth"
          />
        </div>
      </aside>
    </Transition>

    <div class="mix-content flex h-full min-w-0 flex-1 flex-col">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/*
 * 骨架、间距、排版、取色全部走模板上的 Tailwind 工具类。
 * 保留的三段 CSS 各有不可替代的理由：
 * 1) .mix-primary :deep(...) —— 覆写库内菜单项排版（图标在上小字在下），要穿透组件；
 * 2) .mix-secondary 的宽度与 .is-floating 的定位 —— 宽度既受 --mix-secondary-w 变量
 *    控制，又要被下面的折叠动画改成 0，写在同文件靠后的 CSS 才能稳定压过工具类；
 * 3) .mix-collapse-* 过渡 —— Vue Transition 自动生成的类名，无法用工具类表达。
 */

/* 图标在上、小字在下；默认配置只渲染图标 */
.mix-primary :deep(.ivu-menu-vertical > .ivu-menu-item) {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60px;
  padding: 6px 2px;
  line-height: 1.2;
  text-align: center;
}

/* 库内 .ivu-icon 的 6px 右外边距是为「图标 + 文字」横排准备的。
   这里是纵向排列，留着它会把图标推离中线 3px，两种显示状态都要清掉 */
.mix-primary :deep(.ivu-menu-vertical > .ivu-menu-item .menu-icon) {
  margin-right: 0;
}

/* 宽度由动画控制（0 ↔ 200px），所以 flex-basis 交给宽度、整体裁切溢出 */
.mix-secondary {
  width: var(--mix-secondary-w, 200px);
}

/* 取消固定：覆盖在内容之上，不占布局宽度 */
.mix-secondary.is-floating {
  position: fixed;
  top: 0;
  left: 64px;
  z-index: 1200;

  /* zoom 下 vh 不补偿，按字号比例放大后渲染高度才等于视口高度 */
  height: calc(100vh / var(--admin-font-zoom, 1));
  box-shadow: var(--shadow-lg);
}

/* 内层定宽：外层收窄时内容不回流，只被裁切，形成"从左向右拉开"的观感 */
.mix-secondary__inner {
  width: var(--mix-secondary-w, 200px);
}

.mix-secondary :deep(.ivu-menu-light.ivu-menu-vertical) {
  background: transparent;
}
.mix-secondary :deep(.ivu-menu-light.ivu-menu-vertical .ivu-menu-item-active),
.mix-secondary :deep(.ivu-menu-light.ivu-menu-vertical .ivu-menu-item:hover) {
  color: var(--admin-color-primary);
  background: var(--admin-bg-hover);
}
html.dark .mix-secondary :deep(.ivu-menu-light .ivu-menu-item),
html.dark .mix-secondary :deep(.ivu-menu-light .ivu-menu-submenu-title) {
  color: var(--admin-text-regular);
}

/* 折叠动画：宽度 0 ↔ 200px，右侧边缘外移/内收，即"从左向右展开、从右向左收回" */
.mix-collapse-enter-active,
.mix-collapse-leave-active {
  overflow: hidden;
  transition:
    width 0.24s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.2s ease;
}
.mix-collapse-enter-from,
.mix-collapse-leave-to {
  width: 0;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .mix-collapse-enter-active,
  .mix-collapse-leave-active {
    transition: none;
  }
}

/* 移动端不展示双菜单，内容区独占宽度 */
.mix-layout.is-mobile .mix-primary,
.mix-layout.is-mobile .mix-secondary {
  display: none;
}
</style>
