/**
 * 系统用户管理 Mock 数据
 *
 * 覆盖 ProTable 列表查询/分页/排序 与 ProForm 新增/编辑提交两类联调场景。
 * 所有 mock 函数签名与 src/api/system.ts 完全一致（Mock 与 TS 类型零偏差）。
 */
import type { ApiResponse, PageResult, UserPayload, UserQuery, UserVO } from '@/types/api'
import { mockDelay, mockFail, mockOk } from './index'

/** 内存用户表（模拟后端数据库行） */
let users: UserVO[] = [
  {
    id: 1,
    username: 'admin',
    nickname: '超级管理员',
    mobile: '13800000001',
    email: 'admin@z-admin.dev',
    status: 0,
    createdAt: '2026-01-01 09:00:00',
  },
  {
    id: 2,
    username: 'zhangsan',
    nickname: '张三',
    mobile: '13800000002',
    email: 'zhangsan@z-admin.dev',
    status: 0,
    createdAt: '2026-01-02 10:12:00',
  },
  {
    id: 3,
    username: 'lisi',
    nickname: '李四',
    mobile: '13800000003',
    email: 'lisi@z-admin.dev',
    status: 1,
    createdAt: '2026-01-03 11:24:00',
  },
  {
    id: 4,
    username: 'wangwu',
    nickname: '王五',
    mobile: '13800000004',
    email: 'wangwu@z-admin.dev',
    status: 0,
    createdAt: '2026-01-04 14:05:00',
  },
  {
    id: 5,
    username: 'zhaoliu',
    nickname: '赵六',
    mobile: '13800000005',
    email: 'zhaoliu@z-admin.dev',
    status: 1,
    createdAt: '2026-01-05 16:40:00',
  },
  {
    id: 6,
    username: 'sunqi',
    nickname: '孙七',
    mobile: '13800000006',
    email: 'sunqi@z-admin.dev',
    status: 0,
    createdAt: '2026-01-06 08:30:00',
  },
  {
    id: 7,
    username: 'zhouba',
    nickname: '周八',
    mobile: '13800000007',
    email: 'zhouba@z-admin.dev',
    status: 0,
    createdAt: '2026-01-07 09:18:00',
  },
  {
    id: 8,
    username: 'wujiu',
    nickname: '吴九',
    mobile: '13800000008',
    email: 'wujiu@z-admin.dev',
    status: 1,
    createdAt: '2026-01-08 15:55:00',
  },
  {
    id: 9,
    username: 'zhengshi',
    nickname: '郑十',
    mobile: '13800000009',
    email: 'zhengshi@z-admin.dev',
    status: 0,
    createdAt: '2026-01-09 10:00:00',
  },
  {
    id: 10,
    username: 'wangyi',
    nickname: '王十一',
    mobile: '13800000010',
    email: 'wangyi@z-admin.dev',
    status: 0,
    createdAt: '2026-01-10 13:45:00',
  },
  {
    id: 11,
    username: 'liuer',
    nickname: '刘十二',
    mobile: '13800000011',
    email: 'liuer@z-admin.dev',
    status: 1,
    createdAt: '2026-01-11 17:20:00',
  },
  {
    id: 12,
    username: 'chenqi',
    nickname: '陈十三',
    mobile: '13800000012',
    email: 'chenqi@z-admin.dev',
    status: 0,
    createdAt: '2026-01-12 08:05:00',
  },
]

/** 自增主键（新增用） */
let nextId = 13

/** 重置内存数据（测试隔离用） */
export function resetMockUsers(): void {
  users = users.filter(user => user.id <= 12)
  nextId = 13
}

/** 通用值比较：number 直接比，string 用 localeCompare，其余平局 */
function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b)
  return 0
}

/** 模拟分页查询用户列表（分页 + 关键字过滤 + 服务端排序） */
export function mockGetUserList(query: UserQuery): Promise<ApiResponse<PageResult<UserVO>>> {
  let list = [...users]

  const keyword = query.keyword?.trim()
  if (keyword) {
    list = list.filter(user => `${user.username}${user.nickname}`.includes(keyword))
  }
  if (query.status !== undefined) {
    list = list.filter(user => user.status === query.status)
  }

  if (query.sortField && query.sortOrder !== false) {
    const field = query.sortField as keyof UserVO
    const dir = query.sortOrder === 'desc' ? -1 : 1
    list.sort((a, b) => dir * compareValues(a[field], b[field]))
  }

  const pageNum = query.pageNum ?? 1
  const pageSize = query.pageSize ?? 10
  const start = (pageNum - 1) * pageSize

  return mockDelay(mockOk({ list: list.slice(start, start + pageSize), total: list.length }))
}

/** 模拟新增用户（ProForm 提交）：返回服务端生成的主键 id */
export function mockCreateUser(payload: UserPayload): Promise<ApiResponse<number>> {
  const id = nextId++
  users.push({
    id,
    username: payload.username,
    nickname: payload.nickname,
    mobile: payload.mobile,
    email: payload.email,
    status: payload.status,
    createdAt: '2026-11-20 00:00:00',
  })
  return mockDelay(mockOk(id))
}

/** 模拟编辑用户（ProForm 提交）：id 不存在时返回业务失败分支 */
export function mockUpdateUser(id: number, payload: UserPayload): Promise<ApiResponse<null>> {
  const target = users.find(user => user.id === id)
  if (!target) {
    return mockDelay(mockFail(null, `用户不存在：${id}`))
  }
  Object.assign(target, payload)
  return mockDelay(mockOk(null))
}

/** 模拟删除用户：id 不存在时返回业务失败分支 */
export function mockDeleteUser(id: number): Promise<ApiResponse<null>> {
  const index = users.findIndex(user => user.id === id)
  if (index === -1) {
    return mockDelay(mockFail(null, `用户不存在：${id}`))
  }
  users.splice(index, 1)
  return mockDelay(mockOk(null))
}
