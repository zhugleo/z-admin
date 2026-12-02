import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, deleteUser, getUserList, updateUser } from '@/api/system'
import type { UserPayload, UserQuery } from '@/types/api'
import { resetMockUsers } from '../../../mock/system'

/** 测试环境 USE_MOCK=true，api 函数直连 mock 分支，验证契约端到端零偏差 */
describe('api/system（mock 分支契约验证）', () => {
  beforeEach(() => resetMockUsers())

  it('getUserList 默认分页：第 1 页 10 条、total 12', async () => {
    const res = await getUserList({})
    expect(res.code).toBe(200)
    expect(res.data.total).toBe(12)
    expect(res.data.list).toHaveLength(10)
    expect(res.data.list[0]?.id).toBe(1)
  })

  it('getUserList 第二页返回剩余 2 条', async () => {
    const res = await getUserList({ pageNum: 2, pageSize: 10 })
    expect(res.data.total).toBe(12)
    expect(res.data.list).toHaveLength(2)
    expect(res.data.list[0]?.id).toBe(11)
  })

  it('getUserList keyword 模糊匹配用户名与昵称', async () => {
    const res = await getUserList({ keyword: '张三' })
    expect(res.data.total).toBe(1)
    expect(res.data.list[0]?.username).toBe('zhangsan')
  })

  it('getUserList status 精确过滤', async () => {
    const res = await getUserList({ status: 1 })
    expect(res.data.total).toBe(4)
    expect(res.data.list.every(user => user.status === 1)).toBe(true)
  })

  it('getUserList 服务端排序：createdAt desc', async () => {
    const res = await getUserList({ sortField: 'createdAt', sortOrder: 'desc' })
    expect(res.data.list[0]?.id).toBe(12)
    expect(res.data.list[1]?.id).toBe(11)
  })

  it('getUserList sortOrder=false 时不参与排序', async () => {
    const res = await getUserList({ sortField: 'id', sortOrder: false })
    expect(res.data.list[0]?.id).toBe(1)
  })

  it('createUser 返回自增主键并可被查询到', async () => {
    const payload: UserPayload = { username: 'newuser', nickname: '新用户', status: 0 }
    const created = await createUser(payload)
    expect(created.code).toBe(200)
    expect(created.data).toBe(13)

    const res = await getUserList({ keyword: 'newuser' })
    expect(res.data.total).toBe(1)
    expect(res.data.list[0]?.nickname).toBe('新用户')
  })

  it('updateUser 覆盖更新；id 不存在走业务失败分支', async () => {
    const payload: UserPayload = { username: 'lisi', nickname: '李四改', status: 0 }
    const updated = await updateUser(3, payload)
    expect(updated.code).toBe(200)
    expect(updated.data).toBeNull()

    const res = await getUserList({ keyword: 'lisi' })
    expect(res.data.list[0]?.nickname).toBe('李四改')
    expect(res.data.list[0]?.status).toBe(0)

    const missing = await updateUser(999, payload)
    expect(missing.code).not.toBe(200)
    expect(missing.message).toContain('999')
  })

  it('deleteUser 删除记录；id 不存在走业务失败分支', async () => {
    const removed = await deleteUser(1)
    expect(removed.code).toBe(200)

    const res = await getUserList({ keyword: 'admin' })
    expect(res.data.total).toBe(0)

    const missing = await deleteUser(1)
    expect(missing.code).not.toBe(200)
  })

  it('查询入参符合 UserQuery 契约（全可选字段组合可用）', async () => {
    const query: UserQuery = {
      pageNum: 1,
      pageSize: 5,
      sortField: 'id',
      sortOrder: 'asc',
      keyword: '',
      status: 0,
    }
    const res = await getUserList(query)
    expect(res.data.list).toHaveLength(5)
  })
})
