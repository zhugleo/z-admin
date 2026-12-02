<script setup lang="ts">
/**
 * 偏好设置分区：通知开关列表，改动即保存，失败回滚。
 * 数据读自 user store 的 notifications。
 */
import { storeToRefs } from 'pinia'
import { Message, Switch } from 'view-ui-plus'
import { useUserStore } from '@/store/modules/user'
import type { NotificationPreferences } from '@/api/user'

defineOptions({ name: 'PreferencesSection' })

const userStore = useUserStore()
const { notifications } = storeToRefs(userStore)

const preferenceItems: Array<{
  key: keyof NotificationPreferences
  title: string
  desc: string
}> = [
  { key: 'account', title: '账户密码', desc: '其他用户的消息将以站内信的形式通知' },
  { key: 'system', title: '系统消息', desc: '系统消息将以站内信的形式通知' },
  { key: 'todo', title: '待办任务', desc: '待办任务将以站内信的形式通知' },
]

/** 改动即保存，失败时把开关拨回原值 */
async function updateNotification(
  key: keyof NotificationPreferences,
  value: boolean,
): Promise<void> {
  const previous = notifications.value[key]
  try {
    await userStore.updateProfile({
      notifications: { ...notifications.value, [key]: value },
    })
  } catch {
    Message.error('偏好设置保存失败')
    notifications.value = { ...notifications.value, [key]: previous }
  }
}
</script>

<template>
  <div>
    <h2 class="profile-title mb-6 text-lg font-semibold text-text-primary">偏好设置</h2>
    <div class="profile-preferences max-w-[900px]">
      <div
        v-for="item in preferenceItems"
        :key="item.key"
        class="profile-preference flex items-center justify-between gap-6 border-b border-border-light px-1 py-5"
      >
        <div>
          <p class="profile-preference__title mb-1.5 text-sm font-semibold text-text-primary">
            {{ item.title }}
          </p>
          <p class="profile-preference__desc m-0 text-xs text-text-secondary">
            {{ item.desc }}
          </p>
        </div>
        <Switch
          size="small"
          :model-value="notifications[item.key]"
          @update:model-value="(v: unknown) => updateNotification(item.key, Boolean(v))"
        />
      </div>
    </div>
  </div>
</template>
