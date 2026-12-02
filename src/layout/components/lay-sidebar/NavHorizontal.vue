<script setup lang="ts">
/**
 * 横向侧栏（顶部菜单模式）：深色顶栏横向渲染 wholeMenus，含 Logo 与右侧工具入口。
 * 菜单超出中间区域时横向滚动；下拉层被改成 fixed 定位，避免被滚动容器裁掉。
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Menu } from 'view-ui-plus'
import { useNav } from '@/layout/hooks/useNav'
import {
  findMenuElement,
  onMenuReveal,
  revealMenuPath,
  scrollElementIntoView,
} from '@/layout/hooks/useMenuReveal'
import { useSettingsStore } from '@/store/modules/settings'
import SystemLogo from '@/components/SystemLogo'
import SidebarItem from './components/SidebarItem.vue'
import SidebarFullScreen from './components/SidebarFullScreen.vue'
import { resolveDropdownPosition } from './dropdown-position'
import LaySearch from '../lay-search/index.vue'
import LayNotice from '../lay-notice/index.vue'
import SettingButton from '../lay-navbar/SettingButton.vue'
import UserMenu from '../lay-navbar/UserMenu.vue'

defineOptions({ name: 'NavHorizontal' })

const { router, device, defaultActive, wholeMenus, title, getTopMenuPath, getMenuAncestors } =
  useNav()
const settingsStore = useSettingsStore()

const menuRef = ref<HTMLElement | null>(null)
const menuInstanceRef = ref<{
  updateActiveName?: () => void
  updateOpened?: () => void
} | null>(null)

/** 多层路由的父级链交给 Menu 的 open-names，避免 hover 定时器被真实 mouseleave 打断 */
const openedNames = computed(() => getMenuAncestors(defaultActive.value))
watch(
  [defaultActive, () => wholeMenus.value.length, () => openedNames.value.join('/')],
  () => {
    void nextTick(() => {
      menuInstanceRef.value?.updateOpened?.()
      menuInstanceRef.value?.updateActiveName?.()
    })
  },
  { immediate: true },
)

/** 定位/展开都是延时任务，卸载时统一清理，避免路由切走后还写 DOM */
const revealTimers: number[] = []
function defer(task: () => void, delay: number): void {
  revealTimers.push(window.setTimeout(task, delay))
}
onBeforeUnmount(() => revealTimers.forEach(id => window.clearTimeout(id)))

/**
 * 横向子菜单是库内的绝对定位下拉，处在 overflow 滚动容器里会被整块裁掉。
 * 这里在下拉出现前把它的定位改成视口坐标（CSS 用 fixed + 这两个变量），
 * 既保住滚动，又让二级菜单完整浮在内容之上。
 *
 * 关键：坐标必须写在「每个下拉层自己」身上。之前统一取最近一级子菜单的坐标，
 * 三级下拉会继承二级的变量值，结果整个三级面板严丝合缝压在二级面板上。
 * 现在二级挂在触发项下方、三级挂在触发项右侧，各自独立计算。
 */
function positionDropdownElement(submenu: HTMLElement): void {
  const drop = submenu.querySelector('.ivu-select-dropdown') as HTMLElement | null
  if (!drop) return

  const rect = submenu.getBoundingClientRect()
  // 顶栏一级子菜单的父节点是 ul.ivu-menu，下拉层里的嵌套子菜单是 ul.ivu-menu-drop-list
  const isRoot = submenu.parentElement?.classList.contains('ivu-menu') ?? false

  const apply = (): void => {
    const { left, top } = resolveDropdownPosition(rect, {
      isRoot,
      width: drop.offsetWidth || 160,
      viewportWidth: window.innerWidth,
    })
    drop.style.setProperty('--h-drop-left', `${left}px`)
    drop.style.setProperty('--h-drop-top', `${top}px`)
  }
  apply()
  // 首次出现时宽度还是 0，下一帧拿到真实宽度后再校正一次
  window.requestAnimationFrame(apply)
}

function positionDropdown(event: Event): void {
  const target = event.target as HTMLElement | null
  const submenu = target?.closest('.ivu-menu-submenu') as HTMLElement | null
  if (!submenu || !menuRef.value?.contains(submenu)) return
  positionDropdownElement(submenu)

  const isRoot = submenu.parentElement?.classList.contains('ivu-menu') ?? false
  if (isRoot) scheduleRootReveal(submenu)
}

/** 库的 hover 展开有 250ms 延时，等展开后再处理当前路由子项的可见性 */
function scheduleRootReveal(submenu: HTMLElement): void {
  defer(() => {
    if (submenu.classList.contains('ivu-menu-opened')) revealActiveChild(submenu)
  }, 300)
}

/** 下拉超出视口下沿时上移并限高，让内部滚动能把目标滚进来 */
function fitDropdown(drop: HTMLElement): void {
  const rect = drop.getBoundingClientRect()
  const gap = 8
  if (rect.bottom <= window.innerHeight - gap) {
    drop.style.maxHeight = ''
    drop.style.overflowY = ''
    return
  }
  const top = Math.max(gap, window.innerHeight - rect.height - gap)
  drop.style.setProperty('--h-drop-top', `${Math.round(top)}px`)
  const available = Math.max(120, window.innerHeight - top - gap)
  drop.style.maxHeight = `${Math.round(available)}px`
  drop.style.overflowY = 'auto'
}

/** 下拉打开后展开目标父级，并把目标滚进下拉/视口 */
function revealActiveChild(rootSubmenu: HTMLElement): void {
  const drop = rootSubmenu.querySelector('.ivu-select-dropdown') as HTMLElement | null
  if (!drop) return
  const target = findMenuElement(drop, defaultActive.value)
  if (!target) return

  const ancestors: HTMLElement[] = []
  let cursor: HTMLElement | null = target.parentElement
  while (cursor && cursor !== rootSubmenu) {
    if (cursor.classList.contains('ivu-menu-submenu') && drop.contains(cursor)) {
      ancestors.push(cursor)
    }
    cursor = cursor.parentElement
  }
  // 父级展开由 open-names 驱动，这里只负责定位与滚动

  defer(() => {
    positionDropdownElement(rootSubmenu)
    ancestors.forEach(positionDropdownElement)
    fitDropdown(drop)
    scrollElementIntoView(drop, target, 'y')
  }, 300)
}

/**
 * 标签定位：滚到一级；多层路由还要主动展开一级与父级子菜单，
 * 否则用户只看到高亮的叶子藏在没展开的下拉里。
 */
onMenuReveal(path => {
  const topPath = getTopMenuPath(path)
  revealMenuPath(menuRef.value, topPath, 'x')
  const top = findMenuElement(menuRef.value, topPath)
  if (!top?.classList.contains('ivu-menu-submenu')) return
  void nextTick(() => {
    menuInstanceRef.value?.updateOpened?.()
    menuInstanceRef.value?.updateActiveName?.()
    revealActiveChild(top)
  })
})
</script>

<template>
  <header
    class="horizontal-header relative z-10 flex h-14 items-center gap-3 bg-bg-sidebar px-4 text-sidebar-text shadow-header"
  >
    <div
      class="horizontal-left flex cursor-pointer items-center gap-2 whitespace-nowrap"
      @click="router.push('/')"
    >
      <SystemLogo :size="24" />
      <span
        v-if="settingsStore.showLogo"
        class="horizontal-title font-semibold text-sidebar-text"
        >{{ title }}</span
      >
    </div>
    <div
      ref="menuRef"
      class="horizontal-menu min-w-0 flex-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      @mouseover="positionDropdown"
      @focusin="positionDropdown"
    >
      <Menu
        ref="menuInstanceRef"
        mode="horizontal"
        theme="dark"
        :active-name="defaultActive"
        :open-names="openedNames"
      >
        <SidebarItem
          v-for="route in wholeMenus"
          :key="route.path"
          :item="route"
          :base-path="route.path"
          :collapsed="false"
        />
      </Menu>
    </div>
    <div class="horizontal-right flex items-center gap-1.5 whitespace-nowrap">
      <LaySearch />
      <LayNotice />
      <SidebarFullScreen />
      <SettingButton class="horizontal-setting" />
      <UserMenu dark :show-name="device !== 'mobile'" />
    </div>
  </header>
</template>

<style scoped>
/* 顶栏骨架走模板上的 Tailwind 工具类。
   下面全是必须穿透库内结构或依赖库类名的规则：菜单项 float→flex 对齐 56px、
   下拉层跳出 overflow 裁切的 fixed 定位。 */

/* 库内用 float + 60px 行高，改成 flex 才能一行不换行地滚动，并与 56px 顶栏对齐 */
.horizontal-menu :deep(.ivu-menu-horizontal) {
  display: flex;
  flex-wrap: nowrap;
  height: 56px;
  line-height: 56px;
}
.horizontal-menu :deep(.ivu-menu-horizontal > .ivu-menu-item),
.horizontal-menu :deep(.ivu-menu-horizontal > .ivu-menu-submenu) {
  float: none;
  flex: 0 0 auto;
  height: 56px;
  line-height: 56px;
}

/* 下拉层跳出滚动容器的裁切：位置由 positionDropdown 写入 CSS 变量 */
.horizontal-menu :deep(.ivu-select-dropdown) {
  position: fixed !important;
  top: var(--h-drop-top, 56px) !important;
  left: var(--h-drop-left, 0) !important;
  z-index: 1100 !important;
  transform: none !important;
}
.horizontal-right :deep(.fullscreen-btn:hover) {
  background: color-mix(in srgb, currentcolor 12%, transparent);
}
</style>
