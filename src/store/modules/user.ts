/**
 * user store：登录用户身份、角色与权限数据
 *
 * 初始值来自本地存储（跨标签共享），字段与 store.d.ts 的 UserState 一致。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  updateUserProfile,
  type NotificationPreferences,
  type UpdateProfileParams,
  type UserInfo,
} from '@/api/user'
import { getUserInfoFromStorage, removeToken, setUserInfoToStorage } from '@/utils/auth'
import { RESULT_CODE } from '@/utils/http/constants'

/** user store（setup 写法） */
export const useUserStore = defineStore('user', () => {
  const stored = getUserInfoFromStorage()

  const token = ref<string>(stored?.accessToken ?? '')
  const avatar = ref<string>(stored?.avatar ?? '')
  const username = ref<string>(stored?.username ?? '')
  const nickname = ref<string>(stored?.nickname ?? '')
  const roles = ref<string[]>(stored?.roles ?? [])
  const permissions = ref<string[]>(stored?.permissions ?? [])
  const email = ref<string>(stored?.email ?? '')
  const phone = ref<string>(stored?.phone ?? '')
  const bio = ref<string>(stored?.bio ?? '')
  const securityQuestion = ref<string>(stored?.securityQuestion ?? '')
  const securityAnswer = ref<string>(stored?.securityAnswer ?? '')
  const notifications = ref<NotificationPreferences>(
    stored?.notifications ?? { account: true, system: true, todo: true },
  )
  const isRemembered = ref<boolean>(false)
  const loginDay = ref<number>(0)

  /** 更新令牌（无感刷新后由请求层同步） */
  function setToken(value: string): void {
    token.value = value
  }

  /** 更新头像 */
  function setAvatar(value: string): void {
    avatar.value = value
  }

  /** 更新用户名 */
  function setUsername(value: string): void {
    username.value = value
  }

  /** 更新昵称 */
  function setNickname(value: string): void {
    nickname.value = value
  }

  /** 更新角色集合 */
  function setRoles(value: string[]): void {
    roles.value = value
  }

  /** 更新按钮权限码集合 */
  function setPermissions(value: string[]): void {
    permissions.value = value
  }

  /** 一次性写入用户信息（含角色与权限），并持久化到本地存储 */
  function setUserInfo(info: UserInfo): void {
    avatar.value = info.avatar
    username.value = info.username
    nickname.value = info.nickname
    roles.value = info.roles
    permissions.value = info.permissions
    email.value = info.email ?? ''
    phone.value = info.phone ?? ''
    bio.value = info.bio ?? ''
    securityQuestion.value = info.securityQuestion ?? ''
    securityAnswer.value = info.securityAnswer ?? ''
    notifications.value = info.notifications ?? { account: true, system: true, todo: true }
    setUserInfoToStorage({
      accessToken: token.value,
      refreshToken: stored?.refreshToken ?? '',
      expires: stored?.expires ?? Date.now(),
      ...info,
    })
  }

  /** 修改个人资料：服务端返回完整用户信息，写回 store 并同步本地存储 */
  async function updateProfile(payload: UpdateProfileParams): Promise<void> {
    const res = await updateUserProfile(payload)
    if (res.code !== RESULT_CODE.SUCCESS) throw new Error(res.message || '资料修改失败')
    setUserInfo(res.data)
  }

  /** 记住我设置 */
  function setRemembered(value: boolean, day = 0): void {
    isRemembered.value = value
    loginDay.value = day
  }

  /** 重置登录态（退出登录） */
  function reset(): void {
    token.value = ''
    avatar.value = ''
    username.value = ''
    nickname.value = ''
    roles.value = []
    permissions.value = []
    email.value = ''
    phone.value = ''
    bio.value = ''
    securityQuestion.value = ''
    securityAnswer.value = ''
    notifications.value = { account: true, system: true, todo: true }
    isRemembered.value = false
    loginDay.value = 0
    removeToken()
  }

  return {
    token,
    avatar,
    username,
    nickname,
    roles,
    permissions,
    email,
    phone,
    bio,
    securityQuestion,
    securityAnswer,
    notifications,
    isRemembered,
    loginDay,
    setToken,
    setAvatar,
    setUsername,
    setNickname,
    setRoles,
    setPermissions,
    setUserInfo,
    updateProfile,
    setRemembered,
    reset,
  }
})

/** 兼容旧代码的 hook 入口 */
export function useUserStoreHook(): ReturnType<typeof useUserStore> {
  return useUserStore()
}
