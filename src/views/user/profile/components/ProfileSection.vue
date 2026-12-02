<script setup lang="ts">
/**
 * 个人信息分区：头像上传 + 昵称/邮箱/电话/简介表单。
 * 资料读写走 user store（含本地持久化），头像上传走后端 uploadFile。
 */
import { computed, reactive, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Button, Input, Message, Upload } from 'view-ui-plus'
import ReAvatar from '@/components/ReAvatar'
import { uploadFile } from '@/api/upload'
import { useUserStore } from '@/store/modules/user'
import { RESULT_CODE } from '@/utils/http/constants'
import { validateEmail, validateNickname, validatePhone } from '../validation'

defineOptions({ name: 'ProfileSection' })

const userStore = useUserStore()
const { avatar, nickname, email, phone, bio, username } = storeToRefs(userStore)

const profileForm = reactive({
  nickname: nickname.value,
  email: email.value,
  phone: phone.value,
  bio: bio.value,
})

const savingProfile = ref(false)
const savingAvatar = ref(false)

const displayName = computed(() => nickname.value || username.value || '未登录')

/** 头像上传后立即持久化，避免"上传了但没保存" */
function handleAvatarUpload(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!['jpg', 'jpeg', 'png'].includes(ext)) {
    Message.warning('头像仅支持 jpg / jpeg / png 格式')
    return false
  }
  if (file.size > 2 * 1024 * 1024) {
    Message.warning('头像大小不能超过 2MB')
    return false
  }
  savingAvatar.value = true
  void uploadFile(file)
    .then(async res => {
      if (res.code !== RESULT_CODE.SUCCESS) {
        Message.error(res.message || '头像上传失败')
        return
      }
      await userStore.updateProfile({ avatar: res.data.url })
      Message.success('头像已更新')
    })
    .catch(() => Message.error('头像上传失败，请稍后重试'))
    .finally(() => {
      savingAvatar.value = false
    })
  // 自定义上传已接管，阻止 iView 走原生 action
  return false
}

/** 个人信息：昵称必填，邮箱/电话可留空但格式要合法 */
async function saveProfile(): Promise<void> {
  const nicknameError = validateNickname(profileForm.nickname)
  const emailError = validateEmail(profileForm.email)
  const phoneError = validatePhone(profileForm.phone)
  const error = nicknameError ?? emailError ?? phoneError
  if (error) {
    Message.warning(error)
    return
  }
  savingProfile.value = true
  try {
    await userStore.updateProfile({
      nickname: profileForm.nickname.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      bio: profileForm.bio.trim(),
    })
    Message.success('信息已更新')
  } catch {
    Message.error('保存失败，请稍后重试')
  } finally {
    savingProfile.value = false
  }
}
</script>

<template>
  <div>
    <h2 class="profile-title mb-6 text-lg font-semibold text-text-primary">个人信息</h2>
    <div class="profile-fields flex max-w-[720px] flex-col gap-5">
      <div class="profile-field">
        <span class="profile-field__label text-[13px] text-text-regular">头像</span>
        <div class="profile-avatar flex items-center gap-4">
          <ReAvatar :avatar="avatar" :name="displayName" :size="64" />
          <Upload
            :action="''"
            :show-upload-list="false"
            :before-upload="handleAvatarUpload"
            accept="image/jpeg,image/png"
          >
            <Button icon="ios-cloud-upload-outline" :loading="savingAvatar">更新头像</Button>
          </Upload>
          <span class="profile-field__hint text-xs text-text-placeholder"
            >支持 jpg / png，不超过 2MB</span
          >
        </div>
      </div>

      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular"
          >昵称 <em class="not-italic text-danger">*</em></span
        >
        <Input v-model="profileForm.nickname" :maxlength="20" placeholder="请输入昵称" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">邮箱</span>
        <Input v-model="profileForm.email" placeholder="请输入邮箱" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">联系电话</span>
        <Input v-model="profileForm.phone" placeholder="请输入联系电话" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">简介</span>
        <Input
          v-model="profileForm.bio"
          type="textarea"
          :rows="3"
          :maxlength="56"
          show-word-limit
          placeholder="介绍一下自己"
        />
      </label>
      <Button
        type="primary"
        class="profile-submit min-w-24 self-start"
        :loading="savingProfile"
        @click="saveProfile"
      >
        更新信息
      </Button>
    </div>
  </div>
</template>
