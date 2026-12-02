<script setup lang="ts">
/**
 * 全局搜索（Ctrl+K 唤起）：数据源为权限层已过滤的 flatteningRoutes（只读）。
 * 能力：命中高亮、键盘上下选择、回车跳转、Esc 关闭。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ReIcon from '@/components/ReIcon'
import { usePermissionStore } from '@/store/modules/permission'
import { useBoolean } from '@/layout/hooks/useBoolean'

defineOptions({ name: 'LaySearch' })

interface SearchItem {
  path: string
  title: string
}

interface HighlightSegment {
  text: string
  hit: boolean
}

const router = useRouter()
const permissionStore = usePermissionStore()
const { value: visible, setTrue, setFalse, toggle } = useBoolean(false)

const keyword = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLUListElement | null>(null)

/** 扁平化菜单中带标题的路由（wholeMenus 已由权限层过滤/排序） */
const candidates = computed<SearchItem[]>(() =>
  permissionStore.flatteningRoutes
    .filter(r => r.meta?.title && r.meta?.showLink !== false)
    .map(r => ({ path: r.path, title: String(r.meta.title) })),
)

const results = computed<SearchItem[]>(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return candidates.value.slice(0, 8)
  return candidates.value.filter(r => r.title.toLowerCase().includes(kw)).slice(0, 8)
})

/** 将标题按命中关键词切段，供高亮渲染 */
function highlight(title: string): HighlightSegment[] {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return [{ text: title, hit: false }]
  const lower = title.toLowerCase()
  const segments: HighlightSegment[] = []
  let cursor = 0
  while (cursor < title.length) {
    const index = lower.indexOf(kw, cursor)
    if (index === -1) {
      segments.push({ text: title.slice(cursor), hit: false })
      break
    }
    if (index > cursor) segments.push({ text: title.slice(cursor, index), hit: false })
    segments.push({ text: title.slice(index, index + kw.length), hit: true })
    cursor = index + kw.length
  }
  return segments
}

/** 关键词或结果变化时重置选中项 */
watch(results, () => {
  activeIndex.value = 0
})

/** 将激活项滚动到可视区域 */
watch(activeIndex, () => {
  nextTick(() => {
    listRef.value?.children[activeIndex.value]?.scrollIntoView({ block: 'nearest' })
  })
})

function go(item: SearchItem): void {
  void router.push(item.path)
  keyword.value = ''
  setFalse()
}

function onEnter(): void {
  const item = results.value[activeIndex.value]
  if (item) go(item)
}

function moveActive(step: number): void {
  const len = results.value.length
  if (!len) return
  activeIndex.value = (activeIndex.value + step + len) % len
}

function onInputKeydown(e: KeyboardEvent): void {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    moveActive(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    moveActive(-1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    onEnter()
  }
}

function onKeydown(e: KeyboardEvent): void {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    toggle()
  } else if (e.key === 'Escape') {
    setFalse()
  }
}

// 打开时清空关键词并聚焦输入框
watch(visible, v => {
  if (v) {
    keyword.value = ''
    activeIndex.value = 0
    void nextTick(() => inputRef.value?.focus())
  }
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <button
    type="button"
    class="lay-search-trigger inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-inherit hover:bg-bg-hover"
    title="搜索菜单 (Ctrl+K)"
    @click="setTrue"
  >
    <ReIcon icon="local/search" :size="18" />
  </button>

  <Teleport to="body">
    <div
      v-if="visible"
      class="lay-search-mask fixed inset-0 z-[3000] flex items-start justify-center bg-bg-mask pt-[15vh]"
      @click.self="setFalse"
    >
      <div
        class="lay-search-modal w-[min(560px,90vw)] overflow-hidden rounded-md bg-bg-elevated shadow-lg"
      >
        <input
          ref="inputRef"
          v-model="keyword"
          class="lay-search-input box-border w-full border-x-0 border-t-0 border-b border-border-light bg-transparent px-4 py-3.5 text-[15px] text-text-primary outline-none"
          placeholder="搜索菜单…"
          @keydown="onInputKeydown"
        />
        <ul
          ref="listRef"
          class="lay-search-results m-0 max-h-90 list-none overflow-y-auto px-0 py-1.5"
        >
          <li
            v-for="(item, index) in results"
            :key="item.path"
            class="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-text-regular hover:bg-bg-hover"
            :class="{ 'is-active bg-bg-hover': index === activeIndex }"
            @mouseenter="activeIndex = index"
            @click="go(item)"
          >
            <span class="lay-search-item__title min-w-0 overflow-hidden text-ellipsis text-sm">
              <template v-for="(seg, i) in highlight(item.title)" :key="i">
                <mark v-if="seg.hit" class="lay-search-hit bg-primary-light px-px text-primary">{{
                  seg.text
                }}</mark>
                <template v-else>{{ seg.text }}</template>
              </template>
            </span>
            <span class="lay-search-item__path flex-none text-xs text-text-secondary">{{
              item.path
            }}</span>
          </li>
          <li
            v-if="results.length === 0"
            class="lay-search-empty cursor-default text-center text-text-placeholder"
          >
            无匹配结果
          </li>
        </ul>
        <div
          class="lay-search-footer flex gap-4 border-t border-border-light px-4 py-2 text-xs text-text-secondary"
        >
          <span>↑↓ 选择</span>
          <span>Enter 跳转</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
