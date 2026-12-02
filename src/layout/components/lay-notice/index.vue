<script setup lang="ts">
/**
 * 通知面板：顶栏铃铛入口 + 下拉面板（通知/消息/待办三页签）。
 * 数据为本地演示数据（P4 接入真实通知 API 后替换数据源），
 * 已读状态在面板内维护，不涉及权限判定。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ReIcon from '@/components/ReIcon'

defineOptions({ name: 'LayNotice' })

interface NoticeItem {
  id: number
  title: string
  desc?: string
  time: string
  read?: boolean
}

type NoticeTab = 'notification' | 'message' | 'todo'

/** 页签定义 */
const TABS: { key: NoticeTab; label: string }[] = [
  { key: 'notification', label: '通知' },
  { key: 'message', label: '消息' },
  { key: 'todo', label: '待办' },
]

/** 本地演示数据（真实数据源 P4 由 data 成员的 API 层提供） */
const noticeData: Record<NoticeTab, NoticeItem[]> = {
  notification: [
    { id: 1, title: '系统上线通知', desc: 'z-admin 框架 P3 组件阶段已交付', time: '09:30' },
    { id: 2, title: '版本发布', desc: 'v0.3.0 新增通知与设置中心', time: '昨天' },
    {
      id: 3,
      title: '维护计划',
      desc: '本周六 22:00 例行维护，预计 30 分钟',
      time: '周一',
      read: true,
    },
  ],
  message: [
    { id: 4, title: '张三 给你发来一条消息', desc: '合同评审意见已回复，请查看', time: '10:12' },
    { id: 5, title: '李四 @了你', desc: '订单详情页字段确认', time: '昨天', read: true },
  ],
  todo: [
    {
      id: 6,
      title: '审批待办：采购申请 #A1024',
      desc: '金额 3,200 元，等待你的审批',
      time: '今天',
    },
    { id: 7, title: '库存盘点任务', desc: '截止本周五 18:00', time: '周二' },
  ],
}

const open = ref(false)
const activeTab = ref<NoticeTab>('notification')
const lists = ref<Record<NoticeTab, NoticeItem[]>>({
  notification: noticeData.notification.map(item => ({ ...item })),
  message: noticeData.message.map(item => ({ ...item })),
  todo: noticeData.todo.map(item => ({ ...item })),
})

const activeList = computed(() => lists.value[activeTab.value])
const unreadCount = computed(
  () =>
    lists.value.notification.filter(item => !item.read).length +
    lists.value.message.filter(item => !item.read).length +
    lists.value.todo.filter(item => !item.read).length,
)

function toggle(): void {
  open.value = !open.value
}

function markRead(item: NoticeItem): void {
  item.read = true
}

function readAll(): void {
  activeList.value.forEach(item => {
    item.read = true
  })
}

function onDocumentClick(e: MouseEvent): void {
  const target = e.target as HTMLElement
  if (open.value && !target.closest('.lay-notice')) open.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>

<template>
  <div class="lay-notice relative inline-flex">
    <button
      type="button"
      class="lay-notice__trigger relative inline-flex h-9 w-9 cursor-pointer items-center justify-center border-0 bg-transparent text-inherit"
      title="通知"
      @click="toggle"
    >
      <ReIcon icon="local/bell" :size="18" />
      <span
        v-if="unreadCount > 0"
        class="lay-notice__badge absolute top-[3px] right-0.5 box-border h-4 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] leading-4 text-text-inverse"
      >
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </button>

    <div
      v-if="open"
      class="lay-notice__panel absolute top-11 right-0 z-[2500] w-80 overflow-hidden rounded-md border border-border-light bg-bg-elevated shadow-lg"
    >
      <div class="lay-notice__head flex items-center gap-1 border-b border-border-light px-3 py-2">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          class="lay-notice__tab relative cursor-pointer rounded border-0 px-2.5 py-1 text-[13px]"
          :class="
            activeTab === tab.key
              ? 'is-active bg-primary-light text-primary'
              : 'bg-transparent text-text-regular'
          "
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
          <span
            v-if="lists[tab.key].some(item => !item.read)"
            class="lay-notice__dot absolute top-1 right-0.5 h-1.5 w-1.5 rounded-full bg-danger"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          class="lay-notice__read-all ml-auto cursor-pointer border-0 bg-transparent px-2 py-1 text-xs text-primary"
          @click="readAll"
        >
          全部已读
        </button>
      </div>
      <ul class="lay-notice__list m-0 max-h-80 list-none overflow-y-auto px-0 py-1">
        <li
          v-for="item in activeList"
          :key="item.id"
          class="flex cursor-pointer items-start gap-2 px-3.5 py-2.5 hover:bg-bg-hover"
          :class="{ 'is-read opacity-[0.55]': item.read === true }"
          @click="markRead(item)"
        >
          <span
            class="lay-notice__item-dot mt-1.5 h-2 w-2 flex-none rounded-full"
            :class="!item.read ? 'is-unread bg-danger' : 'bg-transparent'"
            aria-hidden="true"
          />
          <div class="lay-notice__item-body min-w-0 flex-1">
            <p class="lay-notice__item-title m-0 truncate text-[13px] text-text-primary">
              {{ item.title }}
            </p>
            <p
              v-if="item.desc"
              class="lay-notice__item-desc mt-0.5 truncate text-xs text-text-secondary"
            >
              {{ item.desc }}
            </p>
          </div>
          <span class="lay-notice__item-time flex-none text-xs text-text-placeholder">{{
            item.time
          }}</span>
        </li>
        <li
          v-if="activeList.length === 0"
          class="lay-notice__empty flex cursor-default justify-center px-3.5 py-2.5 text-text-placeholder"
        >
          暂无内容
        </li>
      </ul>
    </div>
  </div>
</template>
