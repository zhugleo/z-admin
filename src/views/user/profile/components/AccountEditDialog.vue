<script setup lang="ts">
/**
 * 账户编辑弹窗：四类修改共用一个弹窗，按 field 分流渲染与提交。
 * 表单状态自持，打开时按当前用户资料回填初值；保存成功后关闭。
 */
import { computed, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Button, Input, Message, Modal } from 'view-ui-plus'
import { useUserStore } from '@/store/modules/user'
import { changeUserPassword } from '@/api/user'
import { RESULT_CODE } from '@/utils/http/constants'
import { validateEmail, validatePasswordForm, validatePhone } from '../validation'

defineOptions({ name: 'AccountEditDialog' })

export type AccountField = 'password' | 'phone' | 'question' | 'email'

const props = defineProps<{
  modelValue: boolean
  field: AccountField
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const userStore = useUserStore()
const { phone, email, securityQuestion, securityAnswer } = storeToRefs(userStore)

const savingAccount = ref(false)

const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
  phone: '',
  email: '',
  question: '',
  answer: '',
})

const accountTitles: Record<AccountField, string> = {
  password: '修改账户密码',
  phone: '修改密保手机',
  question: '设置密保问题',
  email: '修改备用邮箱',
}

const accountDialog = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})
const accountDialogTitle = computed(() => accountTitles[props.field])

// 打开时按当前资料回填初值
watch(
  () => props.modelValue,
  visible => {
    if (!visible) return
    Object.assign(form, {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
      phone: phone.value,
      email: email.value,
      question: securityQuestion.value,
      answer: securityAnswer.value,
    })
  },
)

function close(): void {
  accountDialog.value = false
}

async function save(): Promise<void> {
  const field = props.field
  if (field === 'password') {
    const error = validatePasswordForm(form)
    if (error) {
      Message.warning(error)
      return
    }
    savingAccount.value = true
    try {
      const res = await changeUserPassword({
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      })
      if (res.code !== RESULT_CODE.SUCCESS) {
        Message.error(res.message || '密码修改失败')
        return
      }
      Message.success('密码修改成功')
      close()
    } catch {
      Message.error('密码修改失败，请稍后重试')
    } finally {
      savingAccount.value = false
    }
    return
  }

  if (field === 'phone') {
    const error = validatePhone(form.phone)
    if (error) {
      Message.warning(error)
      return
    }
    try {
      await userStore.updateProfile({ phone: form.phone.trim() })
    } catch {
      Message.error('手机修改失败，请稍后重试')
      return
    }
  } else if (field === 'email') {
    const error = validateEmail(form.email)
    if (error) {
      Message.warning(error)
      return
    }
    try {
      await userStore.updateProfile({ email: form.email.trim() })
    } catch {
      Message.error('邮箱修改失败，请稍后重试')
      return
    }
  } else {
    if (!form.question.trim() || !form.answer.trim()) {
      Message.warning('请填写密保问题与答案')
      return
    }
    try {
      await userStore.updateProfile({
        securityQuestion: form.question.trim(),
        securityAnswer: form.answer.trim(),
      })
    } catch {
      Message.error('密保问题保存失败，请稍后重试')
      return
    }
  }
  Message.success('修改成功')
  close()
}
</script>

<template>
  <Modal
    v-model="accountDialog"
    :title="accountDialogTitle"
    footer-hide
    :mask-closable="false"
    :width="440"
  >
    <div v-if="field === 'password'" class="profile-dialog-fields flex flex-col gap-4">
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">当前密码</span>
        <Input v-model="form.oldPassword" type="password" placeholder="请输入当前密码" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">新密码</span>
        <Input v-model="form.newPassword" type="password" placeholder="请输入新密码" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">确认新密码</span>
        <Input v-model="form.confirmPassword" type="password" placeholder="请再次输入新密码" />
      </label>
    </div>
    <label v-else-if="field === 'phone'" class="profile-field flex flex-col gap-2">
      <span class="profile-field__label text-[13px] text-text-regular">手机号</span>
      <Input v-model="form.phone" placeholder="请输入 11 位手机号" />
    </label>
    <label v-else-if="field === 'email'" class="profile-field flex flex-col gap-2">
      <span class="profile-field__label text-[13px] text-text-regular">备用邮箱</span>
      <Input v-model="form.email" placeholder="请输入备用邮箱" />
    </label>
    <div v-else class="profile-dialog-fields flex flex-col gap-4">
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">密保问题</span>
        <Input v-model="form.question" placeholder="例如：你的出生城市" />
      </label>
      <label class="profile-field flex flex-col gap-2">
        <span class="profile-field__label text-[13px] text-text-regular">答案</span>
        <Input v-model="form.answer" placeholder="请输入答案" />
      </label>
    </div>
    <div class="profile-dialog-actions mt-6 flex justify-end gap-2">
      <Button @click="close">取消</Button>
      <Button type="primary" :loading="savingAccount" @click="save">确定</Button>
    </div>
  </Modal>
</template>
