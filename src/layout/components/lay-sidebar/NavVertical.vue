<script setup lang="ts">
/**
 * 竖向侧栏（左侧菜单模式）：Menu 纵向渲染 wholeMenus。
 * view-ui-plus 的 Menu 无 collapse 属性，折叠通过 width + CSS class 实现：
 * 折叠态只剩图标栏，一级子菜单改为悬浮飞出面板（见下方 .is-collapse 样式）。
 * 折叠触发器只保留页头左侧一个，侧栏底部不再重复放置。
 */
import { computed, nextTick, ref, watch } from 'vue'
import { Menu } from 'view-ui-plus'
import { useNav } from '@/layout/hooks/useNav'
import { onMenuReveal, revealMenuPath } from '@/layout/hooks/useMenuReveal'
import { useSettingsStore } from '@/store/modules/settings'
import SidebarLogo from './components/SidebarLogo.vue'
import SidebarItem from './components/SidebarItem.vue'

defineOptions({ name: 'NavVertical' })

const { isCollapse, defaultActive, wholeMenus, sidebar, device, getParentPaths, getTopMenuPath } =
  useNav()
const settingsStore = useSettingsStore()
const menuWrapRef = ref<HTMLElement | null>(null)

/** 移动端：侧栏改为抽屉（rules/DESIGN.md §3.3 / §7），展开即完整 220px，不再走折叠态 */
const isMobile = computed(() => device.value === 'mobile')
/** 折叠只属于桌面端；移动端抽屉关闭时靠 transform 移出视口，宽度保持 220px */
const collapsed = computed(() => !isMobile.value && isCollapse.value)

/** 折叠态是否连同文字展示（设置项，默认仅图标） */
const showCollapsedText = computed(() => collapsed.value && settingsStore.collapseShowText)

/** 侧栏宽度：rules/DESIGN.md §3.1 —— 默认 220px；折叠 64px，带文字时放宽到 76px */
const menuWidth = computed(() => {
  if (!collapsed.value) return '220px'
  return settingsStore.collapseShowText ? '76px' : '64px'
})

/** 当前激活路径的祖先链：用于展开所在子菜单（深链刷新时不至于只剩一个折叠标题） */
const openedNames = computed(() => getParentPaths(defaultActive.value))

/**
 * 侧栏根节点的类名：搬空的 CSS 规则改用 Tailwind 工具类表达。
 * 折叠态宽度、移动端抽屉的定位与位移都是互斥分支，必须一次性算出，
 * 否则同一个属性会有两个工具类同时命中（如 w-[220px] 与 w-16），谁生效取决于产物顺序。
 *
 * is-collapse / is-show-text / is-mobile / is-open 四个类名必须保留：
 * src/style/sidebar-rail.css 用它们改写库内菜单结构（折叠飞出面板等）。
 */
const railClass = computed<string[]>(() => {
  const common = 'sidebar-container sidebar-rail shrink-0 grow-0 bg-bg-sidebar text-sidebar-text'
  if (isMobile.value) {
    return [
      common,
      'fixed top-0 bottom-0 left-0 z-[2001] h-full w-[220px] basis-[220px]',
      'is-mobile',
      sidebar.value.opened
        ? 'is-open translate-x-0 shadow-md transition-transform duration-200'
        : '-translate-x-full transition-transform duration-200',
    ]
  }
  const width = collapsed.value
    ? settingsStore.collapseShowText
      ? 'w-[76px] basis-[76px]'
      : 'w-16 basis-16'
    : 'w-[220px] basis-[220px]'
  return [
    common,
    'relative z-[11] h-full shadow-sider transition-[width,background-color] duration-200',
    width,
    collapsed.value ? 'is-collapse' : '',
    showCollapsedText.value ? 'is-show-text' : '',
  ]
})

/**
 * Menu 实例：view-ui-plus 的 Menu 只在 active-name 变化时重算高亮，
 * 且 open-names 的 watcher 只赋值不重算展开态。菜单重挂载（折叠/展开、主题切换导致
 * wholeMenus 重算）后高亮与展开态都会被库里打回默认值，而 active-name 没变、
 * 库不会自己重算，这里统一补一次。
 */
const menuRef = ref<{ updateActiveName?: () => void; updateOpened?: () => void } | null>(null)

watch(
  [defaultActive, collapsed, () => settingsStore.collapseShowText, () => wholeMenus.value.length],
  () => {
    void nextTick(() => {
      menuRef.value?.updateOpened?.()
      menuRef.value?.updateActiveName?.()
    })
  },
  { immediate: true },
)

/**
 * 标签定位：先让库重算展开态与高亮，再滚到具体子路由。
 * 折叠窄栏没有子项可见，滚到所在一级即可；飞出面板由库自行展示。
 */
onMenuReveal(path => {
  menuRef.value?.updateOpened?.()
  menuRef.value?.updateActiveName?.()
  void nextTick(() => {
    const target = collapsed.value ? getTopMenuPath(path) : path
    revealMenuPath(menuWrapRef.value, target, 'y')
  })
})
</script>

<template>
  <aside :class="railClass">
    <SidebarLogo v-if="settingsStore.showLogo" :collapse="isCollapse" />
    <div
      ref="menuWrapRef"
      class="sidebar-menu-wrap h-[calc(100%-56px)] overflow-x-hidden overflow-y-auto"
    >
      <!-- theme 固定 dark：库内 .ivu-menu-dark 的底色与悬浮色已在 viewuiplus-bridge.css
           全部改由 --admin-sidebar-* 令牌接管，因此浅色侧栏主题同样可读 -->
      <Menu
        ref="menuRef"
        mode="vertical"
        theme="dark"
        :active-name="defaultActive"
        :open-names="openedNames"
        :width="menuWidth"
        accordion
      >
        <SidebarItem
          v-for="route in wholeMenus"
          :key="route.path"
          :item="route"
          :base-path="route.path"
          :collapsed="collapsed"
        />
      </Menu>
    </div>
  </aside>
</template>
