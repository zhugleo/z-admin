/** 个人中心表单校验（纯函数，便于单测锁定边界） */
import type { ChangePasswordParams } from '@/api/user'

/** 昵称：去空白后 1~20 字 */
export function validateNickname(raw: string): string | null {
  const nickname = raw.trim()
  if (!nickname) return '昵称不能为空'
  if (nickname.length > 20) return '昵称不能超过 20 个字符'
  return null
}

/** 邮箱：允许留空，填了就必须形如 name@domain */
export function validateEmail(raw: string): string | null {
  const email = raw.trim()
  if (!email) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : '邮箱格式不正确'
}

/** 手机号：允许留空，填了就必须是 11 位数字 */
export function validatePhone(raw: string): string | null {
  const phone = raw.trim()
  if (!phone) return null
  return /^\d{11}$/.test(phone) ? null : '手机号需为 11 位数字'
}

/** 密码：三项非空、新密码至少 6 位、两次输入一致 */
export function validatePasswordForm(
  form: ChangePasswordParams & { confirmPassword: string },
): string | null {
  if (!form.oldPassword || !form.newPassword || !form.confirmPassword) {
    return '请填写完整的密码信息'
  }
  if (form.newPassword.length < 6) return '新密码至少 6 位'
  if (form.newPassword !== form.confirmPassword) return '两次输入的新密码不一致'
  return null
}
