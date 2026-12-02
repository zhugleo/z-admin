/**
 * 系统用户管理接口
 *
 * 为 ProTable（列表查询/分页/排序）与 ProForm（新增/编辑提交）提供联调契约：
 * - 查询：getUserList → ApiResponse<PageResult<UserVO>>（request 统一 resolve { list, total }）
 * - 提交：createUser / updateUser / deleteUser
 *
 * 非生产环境走本地 Mock，生产环境经 HttpClient 请求真实后端；
 * 两种分支的函数签名与返回类型严格一致（Mock 与 TS 类型零偏差）。
 */
import type { ApiResponse, PageResult, UserPayload, UserQuery, UserVO } from '@/types/api'
import { http } from '@/utils/http'
import { USE_MOCK } from '@/utils/http/constants'
import * as mock from '../../mock/system'

/** 分页查询用户列表 */
export function getUserList(query: UserQuery): Promise<ApiResponse<PageResult<UserVO>>> {
  return USE_MOCK
    ? mock.mockGetUserList(query)
    : http.get<ApiResponse<PageResult<UserVO>>, UserQuery>('/system/user/list', query)
}

/** 新增用户，返回服务端生成的主键 id */
export function createUser(payload: UserPayload): Promise<ApiResponse<number>> {
  return USE_MOCK
    ? mock.mockCreateUser(payload)
    : http.post<ApiResponse<number>, UserPayload>('/system/user', payload)
}

/** 编辑用户（按 id 覆盖更新） */
export function updateUser(id: number, payload: UserPayload): Promise<ApiResponse<null>> {
  return USE_MOCK
    ? mock.mockUpdateUser(id, payload)
    : http.put<ApiResponse<null>, UserPayload>(`/system/user/${id}`, payload)
}

/** 删除用户（按 id） */
export function deleteUser(id: number): Promise<ApiResponse<null>> {
  return USE_MOCK ? mock.mockDeleteUser(id) : http.delete<ApiResponse<null>>(`/system/user/${id}`)
}
