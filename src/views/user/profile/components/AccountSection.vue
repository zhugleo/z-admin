<script setup lang="ts">
/**
 * 账户管理分区：四类账户修改入口（密码/手机/密保/邮箱），点击弹对应表单。
 * 表单状态由 AccountEditDialog 自持，本组件只负责列表展示与弹窗触发。
 */
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Button } from 'view-ui-plus'
import { useUserStore } from '@/store/modules/user'
import AccountEditDialog, { type AccountField } from './AccountEditDialog.vue'

defineOptions({ name: 'AccountSection' })

const userStore = useUserStore()
const { phone, email, securityQuestion } = storeToRefs(userStore)

const dialogVisible = ref(false)
const dialogField = ref<AccountField>('password')

const maskedPhone = computed(() =>
  phone.value ? phone.value.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : '未绑定手机',
)
const maskedEmail = computed(() =>
  email.value ? email.value.replace(/^(.{1,4}).*(@.*)$/, '$1***$2') : '未绑定邮箱',
)

function openDialog(field: AccountField): void {
  dialogField.value = field
  dialogVisible.value = true
}
</script>

<template>
  <div>
    <h2 class="profile-title mb-6 text-lg font-semibold text-text-primary">账户管理</h2>
    <div class="profile-account-list max-w-[900px]">
      <div
        class="profile-account-item flex items-center justify-between gap-6 border-b border-border-light px-1 py-5"
      >
        <div>
          <p class="profile-account-item__title mb-1.5 text-sm font-semibold text-text-primary">
            账户密码
          </p>
          <p class="profile-account-item__desc m-0 text-xs text-text-secondary">
            定期更换密码可提升账户安全
          </p>
        </div>
        <Button type="text" size="small" @click="openDialog('password')">修改</Button>
      </div>
      <div
        class="profile-account-item flex items-center justify-between gap-6 border-b border-border-light px-1 py-5"
      >
        <div>
          <p class="profile-account-item__title mb-1.5 text-sm font-semibold text-text-primary">
            密保手机
          </p>
          <p class="profile-account-item__desc m-0 text-xs text-text-secondary">
            已经绑定手机：{{ maskedPhone }}
          </p>
        </div>
        <Button type="text" size="small" @click="openDialog('phone')">修改</Button>
      </div>
      <div
        class="profile-account-item flex items-center justify-between gap-6 border-b border-border-light px-1 py-5"
      >
        <div>
          <p class="profile-account-item__title mb-1.5 text-sm font-semibold text-text-primary">
            密保问题
          </p>
          <p class="profile-account-item__desc m-0 text-xs text-text-secondary">
            {{ securityQuestion || '未设置密保问题，密保问题可有效保护账户安全' }}
          </p>
        </div>
        <Button type="text" size="small" @click="openDialog('question')">修改</Button>
      </div>
      <div
        class="profile-account-item flex items-center justify-between gap-6 border-b border-border-light px-1 py-5"
      >
        <div>
          <p class="profile-account-item__title mb-1.5 text-sm font-semibold text-text-primary">
            备用邮箱
          </p>
          <p class="profile-account-item__desc m-0 text-xs text-text-secondary">
            已绑定邮箱：{{ maskedEmail }}
          </p>
        </div>
        <Button type="text" size="small" @click="openDialog('email')">修改</Button>
      </div>
    </div>

    <AccountEditDialog v-model="dialogVisible" :field="dialogField" />
  </div>
</template>
