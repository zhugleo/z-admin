<script setup lang="ts">
/**
 * 个人中心：左侧身份导航 + 四个分区（个人信息 / 偏好设置 / 安全日志 / 账户管理）。
 * 各分区抽离为 components/ 下的独立组件，本页只负责身份摘要展示与分区切换。
 */
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Icon } from 'view-ui-plus'
import ReAvatar from '@/components/ReAvatar'
import { useUserStore } from '@/store/modules/user'
import ProfileSection from './components/ProfileSection.vue'
import PreferencesSection from './components/PreferencesSection.vue'
import LogsSection from './components/LogsSection.vue'
import AccountSection from './components/AccountSection.vue'

defineOptions({ name: 'UserProfile' })

type SectionKey = 'profile' | 'preferences' | 'logs' | 'account'

const sections: Array<{ key: SectionKey; label: string; icon: string }> = [
  { key: 'profile', label: '个人信息', icon: 'ios-person-outline' },
  { key: 'preferences', label: '偏好设置', icon: 'ios-options-outline' },
  { key: 'logs', label: '安全日志', icon: 'ios-document-outline' },
  { key: 'account', label: '账户管理', icon: 'ios-card-outline' },
]

const userStore = useUserStore()
const { avatar, username, nickname } = storeToRefs(userStore)

const activeSection = ref<SectionKey>('profile')

const displayName = computed(() => nickname.value || username.value || '未登录')
</script>

<template>
  <div class="profile-shell flex min-h-[600px] items-stretch bg-bg-container">
    <aside class="profile-nav w-50 flex-none border-r border-border-light px-3 py-5">
      <div class="profile-nav__identity flex items-center gap-2.5 px-2 pb-5">
        <ReAvatar :avatar="avatar" :name="displayName" :size="40" />
        <div class="profile-nav__identity-text flex min-w-0 flex-col gap-0.5">
          <strong class="truncate text-sm text-text-primary">{{ displayName }}</strong>
          <span class="text-xs text-text-secondary">{{ username || '-' }}</span>
        </div>
      </div>
      <nav class="profile-nav__menu flex flex-col gap-1" aria-label="个人中心导航">
        <button
          v-for="section in sections"
          :key="section.key"
          type="button"
          class="profile-nav__item flex h-10 cursor-pointer items-center gap-2 rounded-md border-0 px-3 text-left text-[13px]"
          :class="
            activeSection === section.key
              ? 'is-active bg-primary text-white'
              : 'bg-transparent text-text-regular hover:bg-bg-hover'
          "
          @click="activeSection = section.key"
        >
          <Icon :type="section.icon" />
          <span>{{ section.label }}</span>
        </button>
      </nav>
    </aside>

    <section class="profile-content min-w-0 flex-1 px-8 pt-6 pb-10">
      <ProfileSection v-if="activeSection === 'profile'" />
      <PreferencesSection v-else-if="activeSection === 'preferences'" />
      <LogsSection v-else-if="activeSection === 'logs'" />
      <AccountSection v-else />
    </section>
  </div>
</template>
