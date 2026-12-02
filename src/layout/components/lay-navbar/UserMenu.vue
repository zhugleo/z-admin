<script setup lang="ts">
/**
 * 账号下拉：头像（无头像时文字头像）+ 昵称 + 个人中心 / 退出系统。
 * vertical / mix 的浅色顶栏与 horizontal 的深色顶栏共用，dark 只切换文字取色。
 */
import { Dropdown, DropdownMenu, DropdownItem, Icon } from 'view-ui-plus'
import { useNav } from '@/layout/hooks/useNav'
import UserAvatar from '@/components/ReAvatar'

withDefaults(
  defineProps<{
    dark?: boolean
    showName?: boolean
    size?: number
  }>(),
  { dark: false, showName: true, size: 26 },
)

const { username, userAvatar, logout, router } = useNav()

function openProfile(): void {
  void router.push('/user/profile')
}
</script>

<template>
  <Dropdown
    class="user-menu inline-flex items-center"
    :class="dark ? 'user-menu--dark text-sidebar-text' : 'text-text-regular'"
    trigger="click"
    placement="bottom-end"
    transfer
    transfer-class-name="user-menu-dropdown"
  >
    <span
      class="user-menu__trigger inline-flex h-9 cursor-pointer items-center gap-2 rounded-md px-1 hover:bg-[color-mix(in_srgb,currentcolor_12%,transparent)]"
    >
      <UserAvatar :avatar="userAvatar" :name="username || '用户'" :size="size" />
      <span v-if="showName" class="user-menu__name whitespace-nowrap text-[13px]">{{
        username
      }}</span>
    </span>
    <template #list>
      <DropdownMenu>
        <DropdownItem @click="openProfile">
          <Icon type="ios-person-outline" />
          <span>个人中心</span>
        </DropdownItem>
        <DropdownItem divided @click="logout">
          <Icon type="ios-log-out-outline" />
          <span>退出系统</span>
        </DropdownItem>
      </DropdownMenu>
    </template>
  </Dropdown>
</template>
