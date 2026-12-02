/**
 * shared 组合式补充分支：
 * - usePermissionSafe：正常返回 / 契约不符 / hook 抛错（仅告警一次）；
 * - dictLoader：空 code、并发去重、加载失败告警、label 回退；
 * - useFormState：setField / setFields / reset 快照隔离；
 * - withInstall：install 注册全局组件。
 */
import { describe, expect, it, vi } from 'vitest'
import { useFormState } from '@/components/shared/useFormState'
import { usePermissionSafe } from '@/components/shared/usePermissionSafe'
import {
  getDictItems,
  isDictPending,
  loadDictItems,
  matchDictLabel,
} from '@/components/shared/dictLoader'
import { withInstall } from '@/components/shared/withInstall'

const permission = vi.hoisted(() => ({
  usePermission: vi.fn(),
}))

vi.mock('@/router/usePermission', () => permission)

const adapter = vi.hoisted(() => ({
  load: vi.fn(),
}))

vi.mock('@/components/shared/useDictAdapter', () => ({
  useDictAdapter: () => adapter,
}))

describe('usePermissionSafe', () => {
  it('hook 正常返回 -> 原样透出', () => {
    const api = { hasAuth: () => true, hasPerms: () => true }
    permission.usePermission.mockReturnValueOnce(api)
    expect(usePermissionSafe('ReAuth')).toBe(api)
  })

  it('hook 抛错 -> 降级为恒 false 并告警一次', () => {
    permission.usePermission.mockImplementationOnce(() => {
      throw new Error('pinia missing')
    })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const api = usePermissionSafe('RePerms')
    expect(api.hasAuth('x')).toBe(false)
    expect(api.hasPerms('y')).toBe(false)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[RePerms] 权限 hook 不可用'),
      expect.any(Error),
    )
  })

  it('返回值不符合契约 -> 降级为恒 false，且告警不再重复', () => {
    permission.usePermission.mockReturnValueOnce({ hasAuth: 'not-a-function' })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const api = usePermissionSafe('ReAuth')
    expect(api.hasAuth()).toBe(false)
    expect(warnSpy).not.toHaveBeenCalled()
  })
})

describe('dictLoader', () => {
  it('空 dictCode 不触发加载', () => {
    loadDictItems('')
    expect(adapter.load).not.toHaveBeenCalled()
  })

  it('同 code 并发只加载一次，完成后写入缓存并可重复读取', async () => {
    let resolveLoad: (items: Array<{ value: number; label: string }>) => void = () => undefined
    adapter.load.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveLoad = resolve
        }),
    )

    loadDictItems('cache_code')
    loadDictItems('cache_code')
    expect(adapter.load).toHaveBeenCalledTimes(1)
    expect(isDictPending('cache_code')).toBe(true)

    resolveLoad([{ value: 1, label: '启用' }])
    await vi.waitFor(() => expect(isDictPending('cache_code')).toBe(false))
    expect(getDictItems('cache_code')).toEqual([{ value: 1, label: '启用' }])

    // 已加载后再调用不会重新请求
    loadDictItems('cache_code')
    expect(adapter.load).toHaveBeenCalledTimes(1)
  })

  it('加载失败：告警并解除 pending', async () => {
    adapter.load.mockRejectedValueOnce(new Error('500'))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    loadDictItems('fail_code')
    await vi.waitFor(() =>
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('[dictLoader] 字典 "fail_code" 加载失败'),
        expect.any(Error),
      ),
    )
    expect(isDictPending('fail_code')).toBe(false)
    expect(getDictItems('fail_code')).toEqual([])
  })

  it('matchDictLabel：命中返回 label，未命中回退字符串，空值返回空串', () => {
    adapter.load.mockResolvedValueOnce([{ value: 2, label: '禁用' }])
    loadDictItems('label_code')

    return vi
      .waitFor(() => expect(getDictItems('label_code')).toHaveLength(1))
      .then(() => {
        expect(matchDictLabel('label_code', 2)).toBe('禁用')
        expect(matchDictLabel('label_code', 9)).toBe('9')
        expect(matchDictLabel('label_code', null)).toBe('')
        expect(matchDictLabel('label_code', undefined)).toBe('')
      })
  })
})

describe('useFormState', () => {
  it('不传 options：初始为空对象，可正常写入与重置', () => {
    const state = useFormState()
    expect(state.getFields()).toEqual({})
    state.setField('a', 1)
    expect(state.getFields()).toEqual({ a: 1 })
    state.reset()
    expect(state.getFields()).toEqual({})
  })

  it('setField / setFields 合并，getFields 返回副本', () => {
    const state = useFormState({ initialValues: { a: 1 } })
    state.setField('b', 2)
    state.setFields({ c: 3 })
    expect(state.getFields()).toEqual({ a: 1, b: 2, c: 3 })

    const snapshot = state.getFields()
    snapshot.a = 99
    expect(state.model.value.a).toBe(1)
  })

  it('reset 回到构造时快照（浅拷贝隔离）', () => {
    const state = useFormState({ initialValues: { a: 1 } })
    state.setField('a', 2)
    state.setField('b', 3)
    state.reset()
    expect(state.getFields()).toEqual({ a: 1 })
    expect(state.loading.value).toBe(false)
  })
})

describe('withInstall', () => {
  it('install 以约定名称全局注册组件并返回原组件', () => {
    const comp = { name: 'Demo' }
    const app = { component: vi.fn() }

    const installed = withInstall(comp, 'DemoComp')
    installed.install?.(app as never)

    expect(installed).toBe(comp)
    expect(app.component).toHaveBeenCalledWith('DemoComp', comp)
  })
})
