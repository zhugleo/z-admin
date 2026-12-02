<script setup lang="ts">
/**
 * 多标签栏：消费 multiTags store（由权限层对齐）。
 * 能力：增删改关与路由同步、右键菜单（刷新/固定/关闭/关闭其他/关闭全部）、
 * 拖拽排序（常驻/固定标签不可拖拽）、keep-alive 缓存联动（useTag 内处理）。
 * 右侧常驻两个入口：刷新当前标签、标签管理（下拉列出已打开标签）。
 */
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useTag } from '@/layout/hooks/useTag'
import { requestMenuReveal } from '@/layout/hooks/useMenuReveal'
import ReIcon from '@/components/ReIcon'
import MenuIcon from '../lay-sidebar/components/MenuIcon.vue'
import type { MultiTag } from '@/types/store'

defineOptions({ name: 'LayTag' })

const {
  route,
  router,
  multiTags,
  showTags,
  activeTagPath,
  normalTagCount,
  tagLimit,
  addCurrentTag,
  closeTag,
  closeOtherTags,
  closeAllTags,
  refreshTag,
  pinTag,
  moveTag,
} = useTag()

const listRef = ref<HTMLElement | null>(null)
const manageBtnRef = ref<HTMLButtonElement | null>(null)

/** 标签对应的菜单高亮路径：meta.activePath 优先，与 useNav.defaultActive 一致 */
function menuPathOf(tag: MultiTag): string {
  const active = tag.meta?.activePath
  return typeof active === 'string' && active ? active : tag.path
}

/** 非点击导航（前进/后退/关闭当前标签跳转）也要让菜单跟随 */
watch(
  () => route.path,
  () => {
    const active = route.meta.activePath
    requestMenuReveal(typeof active === 'string' && active ? active : route.path)
  },
)

// 路由变化即记录标签（fix: 此前 addCurrentTag 无人调用，非 fixedTag 页面永远不进标签栏）
watch(
  () => route.path,
  () => addCurrentTag(),
  { immediate: true },
)

/** 激活标签滚动到可视区（标签多到需要横向滚动时，切页不会把当前标签留在视野外） */
watch(
  () => route.path,
  () => {
    void nextTick(() => {
      const list = listRef.value
      const active = list?.querySelector<HTMLElement>('.lay-tag.is-active')
      if (!list || !active) return
      const left = active.offsetLeft
      const right = left + active.offsetWidth
      if (left < list.scrollLeft) list.scrollLeft = Math.max(0, left - 8)
      else if (right > list.scrollLeft + list.clientWidth) {
        list.scrollLeft = right - list.clientWidth + 8
      }
    })
  },
)

/** 右键菜单状态 */
const menu = reactive<{ visible: boolean; x: number; y: number; tag: MultiTag | null }>({
  visible: false,
  x: 0,
  y: 0,
  tag: null,
})

/** 标签管理下拉状态（fixed 定位，锚在右侧第二个按钮下方） */
const panel = reactive<{ visible: boolean; x: number; y: number }>({
  visible: false,
  x: 0,
  y: 0,
})

/** 拖拽状态：拖拽源索引与悬浮目标索引 */
const dragIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

/** 菜单/面板尺寸常量（用于边界钳制） */
const MENU_WIDTH = 140
const MENU_HEIGHT = 190
const PANEL_WIDTH = 244

/** 常驻标签与手动固定的标签都不提供关闭入口 */
function closable(tag: MultiTag): boolean {
  return tag.meta?.affix !== true && tag.meta?.fixedTag !== true
}

function closeMenu(): void {
  menu.visible = false
  menu.tag = null
}

function closePanel(): void {
  panel.visible = false
}

/** 打开右键菜单，位置钳制在视口内 */
function openMenu(e: MouseEvent, tag: MultiTag): void {
  closePanel()
  menu.tag = tag
  menu.visible = true
  menu.x = Math.min(e.clientX, window.innerWidth - MENU_WIDTH - 8)
  menu.y = Math.min(e.clientY, window.innerHeight - MENU_HEIGHT - 8)
}

/** 刷新当前选中标签 */
function onRefreshActive(): void {
  refreshTag(route.path)
}

/** 标签管理：以触发按钮为锚点，右对齐展开 */
function togglePanel(): void {
  if (panel.visible) {
    closePanel()
    return
  }
  closeMenu()
  const btn = manageBtnRef.value
  const rect = btn?.getBoundingClientRect()
  if (!btn || !rect) return
  // 帖着标签栏底边展开（按钮本身在栏内，直接用按钮 bottom 会压在栏上）
  const barBottom = btn.closest('.lay-tags')?.getBoundingClientRect().bottom ?? rect.bottom
  panel.x = Math.max(8, Math.min(rect.right - PANEL_WIDTH, window.innerWidth - PANEL_WIDTH - 8))
  panel.y = barBottom + 6
  panel.visible = true
}

function onPanelSelect(tag: MultiTag): void {
  if (tag.path !== route.path) void router.push(tag.path)
  else requestMenuReveal(menuPathOf(tag))
  closePanel()
}

/** 点击标签切换路由（点当前标签不重复导航，但要重新定位菜单） */
function onSelectTag(tag: MultiTag): void {
  if (tag.path !== route.path) void router.push(tag.path)
  else requestMenuReveal(menuPathOf(tag))
}

function onPanelClose(tag: MultiTag): void {
  if (!closable(tag)) return
  closeTag(tag.path)
}

function onMenuRefresh(): void {
  if (menu.tag) refreshTag(menu.tag.path)
  closeMenu()
}

function onMenuPin(): void {
  if (menu.tag) pinTag(menu.tag.path, menu.tag.meta?.fixedTag !== true)
  closeMenu()
}

function onMenuClose(): void {
  if (menu.tag && closable(menu.tag)) closeTag(menu.tag.path)
  closeMenu()
}

function onMenuCloseOther(): void {
  if (menu.tag) closeOtherTags(menu.tag.path)
  closeMenu()
}

function onMenuCloseAll(): void {
  closeAllTags()
  closeMenu()
}

/** 拖拽排序：仅普通标签可拖拽；目标为常驻/固定标签时忽略 */
function onDragStart(e: DragEvent, index: number): void {
  const tag = multiTags.value[index]
  if (!tag || !closable(tag)) return
  dragIndex.value = index
  e.dataTransfer?.setData('text/plain', String(index))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}

function onDragOver(index: number): void {
  dragOverIndex.value = index
}

function onDrop(index: number): void {
  const target = multiTags.value[index]
  if (dragIndex.value !== null && dragIndex.value !== index && target && closable(target)) {
    moveTag(dragIndex.value, index)
  }
  dragIndex.value = null
  dragOverIndex.value = null
}

function onDragEnd(): void {
  dragIndex.value = null
  dragOverIndex.value = null
}

function onDocumentClick(): void {
  closeMenu()
  closePanel()
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') {
    closeMenu()
    closePanel()
  }
}

/** 视口变化后固定定位的浮层会脱离锚点，直接收起 */
function onViewportChange(): void {
  closeMenu()
  closePanel()
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onViewportChange)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onViewportChange)
})
</script>

<template>
  <div
    v-if="showTags"
    class="lay-tags relative z-[5] flex h-11 flex-none items-center bg-bg-container pl-2 shadow-[inset_0_-1px_0_var(--color-border-light)]"
  >
    <div
      ref="listRef"
      class="lay-tags__list flex h-full min-w-0 flex-1 items-center gap-1 overflow-x-auto overflow-y-hidden pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div
        v-for="(tag, index) in multiTags"
        :key="tag.path"
        class="lay-tag inline-flex h-[30px] flex-none items-center gap-1.5 whitespace-nowrap rounded-lg py-0 pr-2 pl-2.5 select-none"
        :class="[
          tag.path === activeTagPath
            ? 'bg-primary-light text-primary'
            : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
          {
            'is-active': tag.path === activeTagPath,
            'is-affix': tag.meta?.affix === true,
            'is-fixed': tag.meta?.fixedTag === true,
            'is-dragover': dragOverIndex === index && dragIndex !== null && dragIndex !== index,
            'shadow-[inset_0_0_0_1.5px_var(--color-primary)]':
              dragOverIndex === index && dragIndex !== null && dragIndex !== index,
            'cursor-default': !closable(tag),
            'cursor-pointer': closable(tag),
          },
        ]"
        :draggable="closable(tag)"
        @click="onSelectTag(tag)"
        @contextmenu.prevent="openMenu($event, tag)"
        @dragstart="onDragStart($event, index)"
        @dragover.prevent="onDragOver(index)"
        @drop.prevent="onDrop(index)"
        @dragend="onDragEnd"
      >
        <MenuIcon :icon="tag.meta?.icon" :title="tag.meta?.title" />
        <span class="lay-tag__title text-xs">{{ tag.meta?.title ?? tag.name }}</span>
        <!-- 固定态用图钉表示，视觉与左右混合菜单二级栏的固定按钮完全一致（同一图标、同一 16px 尺寸） -->
        <ReIcon
          v-if="tag.meta?.fixedTag === true"
          class="lay-tag__pin text-inherit"
          icon="local/pin"
          :size="16"
        />
        <button
          v-else
          type="button"
          class="lay-tag__close inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-inherit"
          :class="
            tag.path === activeTagPath
              ? 'hover:bg-primary hover:text-text-inverse'
              : 'hover:bg-bg-active'
          "
          title="关闭"
          @click.stop="closeTag(tag.path)"
        >
          <ReIcon icon="local/close" :size="12" />
        </button>
      </div>
    </div>

    <!-- 右侧固定工具：刷新当前标签 / 标签管理 -->
    <div class="lay-tags__actions flex flex-none items-center gap-0.5 py-0 pr-2 pl-1.5">
      <button
        type="button"
        class="lay-tags__action inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-text-secondary hover:bg-bg-hover hover:text-text-primary"
        title="刷新当前标签"
        aria-label="刷新当前标签"
        @click.stop="onRefreshActive"
      >
        <ReIcon icon="local/refresh" :size="15" />
      </button>
      <button
        ref="manageBtnRef"
        type="button"
        class="lay-tags__action inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border-0 p-0"
        :class="
          panel.visible
            ? 'is-open bg-bg-active text-primary'
            : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
        "
        title="标签管理"
        aria-label="标签管理"
        @click.stop="togglePanel"
      >
        <ReIcon icon="local/list" :size="15" />
      </button>
    </div>

    <Teleport to="body">
      <div
        v-if="menu.visible"
        class="lay-tag-menu fixed z-[3200] min-w-[132px] rounded-md border border-border-light bg-bg-elevated py-1.5 shadow-lg"
        :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
        @click.stop
      >
        <button
          type="button"
          class="lay-tag-menu__item block w-full cursor-pointer border-0 bg-transparent px-4 py-2 text-left text-[13px] text-text-regular hover:bg-bg-hover disabled:cursor-not-allowed disabled:text-text-placeholder"
          @click="onMenuRefresh"
        >
          刷新
        </button>
        <!-- 常驻标签的固定态由路由决定，不提供「取消固定」 -->
        <button
          v-if="menu.tag?.meta?.affix !== true"
          type="button"
          class="lay-tag-menu__item block w-full cursor-pointer border-0 bg-transparent px-4 py-2 text-left text-[13px] text-text-regular hover:bg-bg-hover disabled:cursor-not-allowed disabled:text-text-placeholder"
          @click="onMenuPin"
        >
          {{ menu.tag?.meta?.fixedTag ? '取消固定' : '固定标签' }}
        </button>
        <button
          v-if="menu.tag?.meta?.affix !== true"
          type="button"
          class="lay-tag-menu__item block w-full cursor-pointer border-0 bg-transparent px-4 py-2 text-left text-[13px] text-text-regular hover:bg-bg-hover disabled:cursor-not-allowed disabled:text-text-placeholder"
          :disabled="menu.tag?.meta?.fixedTag"
          @click="onMenuClose"
        >
          关闭标签
        </button>
        <button
          type="button"
          class="lay-tag-menu__item block w-full cursor-pointer border-0 bg-transparent px-4 py-2 text-left text-[13px] text-text-regular hover:bg-bg-hover disabled:cursor-not-allowed disabled:text-text-placeholder"
          @click="onMenuCloseOther"
        >
          关闭其他
        </button>
        <button
          type="button"
          class="lay-tag-menu__item block w-full cursor-pointer border-0 bg-transparent px-4 py-2 text-left text-[13px] text-text-regular hover:bg-bg-hover disabled:cursor-not-allowed disabled:text-text-placeholder"
          @click="onMenuCloseAll"
        >
          关闭全部
        </button>
      </div>

      <div
        v-if="panel.visible"
        class="lay-tag-panel fixed z-[3200] w-[244px] rounded-lg border border-border-light bg-bg-elevated p-1.5 shadow-lg"
        :style="{ left: `${panel.x}px`, top: `${panel.y}px` }"
        @click.stop
      >
        <div
          class="lay-tag-panel__head flex items-center justify-between px-2 pt-1 pb-2 text-xs text-text-secondary"
        >
          <span>已打开标签</span>
          <span class="lay-tag-panel__count tabular-nums"
            >{{ normalTagCount }} / {{ tagLimit }}</span
          >
        </div>
        <ul class="lay-tag-panel__list m-0 max-h-80 list-none overflow-y-auto p-0">
          <li
            v-for="tag in multiTags"
            :key="tag.path"
            class="lay-tag-panel__row group flex items-center rounded-md hover:bg-bg-hover"
            :class="{
              'is-active': tag.path === activeTagPath,
              'bg-primary-light': tag.path === activeTagPath,
            }"
          >
            <button
              type="button"
              class="lay-tag-panel__item flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent py-0 pr-1 pl-2 text-left text-[13px]"
              :class="tag.path === activeTagPath ? 'text-primary' : 'text-text-regular'"
              @click="onPanelSelect(tag)"
            >
              <MenuIcon :icon="tag.meta?.icon" :title="tag.meta?.title" />
              <span class="lay-tag-panel__title min-w-0 flex-1 truncate">{{
                tag.meta?.title ?? tag.name
              }}</span>
            </button>
            <button
              v-if="closable(tag)"
              type="button"
              class="lay-tag-panel__close mr-1.5 inline-flex h-[18px] w-[18px] flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-text-secondary hover:bg-bg-active hover:text-text-primary"
              :class="
                tag.path === activeTagPath ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              "
              title="关闭"
              @click.stop="onPanelClose(tag)"
            >
              <ReIcon icon="local/close" :size="11" />
            </button>
          </li>
        </ul>
      </div>
    </Teleport>
  </div>
</template>
