/** 个人中心表单校验：昵称与密码的边界条件。 */
import { describe, expect, it } from 'vitest'
import {
  validateEmail,
  validateNickname,
  validatePasswordForm,
  validatePhone,
} from '@/views/user/profile/validation'

describe('views / 个人中心校验', () => {
  it('昵称去空白后不能为空且不超过 20 字', () => {
    expect(validateNickname('   ')).toBe('昵称不能为空')
    expect(validateNickname('a'.repeat(21))).toBe('昵称不能超过 20 个字符')
    expect(validateNickname('  昵称  ')).toBeNull()
  })

  it('邮箱与手机号允许留空，填写时校验格式', () => {
    expect(validateEmail('')).toBeNull()
    expect(validateEmail('bad-email')).toBe('邮箱格式不正确')
    expect(validateEmail('a@b.com')).toBeNull()
    expect(validatePhone('')).toBeNull()
    expect(validatePhone('123')).toBe('手机号需为 11 位数字')
    expect(validatePhone('13900001111')).toBeNull()
  })

  it('密码三项必须填全、新密码至少 6 位且两次一致', () => {
    expect(
      validatePasswordForm({ oldPassword: '', newPassword: 'abcdef', confirmPassword: 'abcdef' }),
    ).toBe('请填写完整的密码信息')
    expect(
      validatePasswordForm({ oldPassword: 'old', newPassword: '12345', confirmPassword: '12345' }),
    ).toBe('新密码至少 6 位')
    expect(
      validatePasswordForm({ oldPassword: 'old', newPassword: 'abcdef', confirmPassword: 'abc' }),
    ).toBe('两次输入的新密码不一致')
    expect(
      validatePasswordForm({
        oldPassword: 'old',
        newPassword: 'abcdef',
        confirmPassword: 'abcdef',
      }),
    ).toBeNull()
  })
})
