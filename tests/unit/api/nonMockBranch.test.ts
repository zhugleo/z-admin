/**
 * API 层的「生产环境」分支：把 USE_MOCK 置为 false 后，各接口应改走 HttpClient，
 * 并保持 URL / method / payload 与后端契约一致；上传接口还要把进度换算成百分比。
 * 同时覆盖字典缓存的三种命中情况（命中 / 版本新鲜但无缓存 / 版本缺失）。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/http/constants', async importOriginal => {
  const actual = await importOriginal<typeof import('@/utils/http/constants')>()
  return { ...actual, USE_MOCK: false }
})

vi.mock('@/utils/http', () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
  },
}))

vi.mock('@/utils/dict', () => ({
  isDictFresh: vi.fn(() => false),
  getDictCache: vi.fn(() => null),
  setDictCache: vi.fn(),
}))

const { http } = await import('@/utils/http')
const { isDictFresh, getDictCache, setDictCache } = await import('@/utils/dict')
const userApi = await import('@/api/user')
const dictApi = await import('@/api/dict')
const systemApi = await import('@/api/system')
const { getAsyncRoutes } = await import('@/api/routes')
const { uploadFile } = await import('@/api/upload')

const mockedHttp = vi.mocked(http)
const ok = { code: 200, message: 'ok', data: null }

beforeEach(() => {
  vi.mocked(isDictFresh).mockReturnValue(false)
  vi.mocked(getDictCache).mockReturnValue(null)
})

describe('api / 非 Mock 分支', () => {
  it('用户接口按契约发出请求', async () => {
    mockedHttp.post.mockResolvedValue(ok as never)
    mockedHttp.get.mockResolvedValue(ok as never)
    mockedHttp.put.mockResolvedValue(ok as never)

    await userApi.login({ username: 'admin', password: '123456' })
    expect(mockedHttp.post).toHaveBeenCalledWith('/auth/login', {
      username: 'admin',
      password: '123456',
    })

    await userApi.refreshToken({ refreshToken: 'refresh-token' })
    expect(mockedHttp.post).toHaveBeenCalledWith('/auth/refresh', { refreshToken: 'refresh-token' })

    await userApi.getUserInfo()
    expect(mockedHttp.get).toHaveBeenCalledWith('/user/info')

    await userApi.logout()
    expect(mockedHttp.post).toHaveBeenCalledWith('/auth/logout')

    await userApi.updateUserProfile({ nickname: '新昵称' })
    expect(mockedHttp.put).toHaveBeenCalledWith('/user/profile', { nickname: '新昵称' })

    await userApi.changeUserPassword({ oldPassword: 'a', newPassword: 'b' })
    expect(mockedHttp.put).toHaveBeenCalledWith('/user/password', {
      oldPassword: 'a',
      newPassword: 'b',
    })

    await userApi.getSecurityLogs({ page: 1, pageSize: 10 })
    expect(mockedHttp.get).toHaveBeenCalledWith('/user/security-logs', { page: 1, pageSize: 10 })
  })

  it('系统用户接口按契约发出请求', async () => {
    mockedHttp.get.mockResolvedValue(ok as never)
    mockedHttp.post.mockResolvedValue(ok as never)
    mockedHttp.put.mockResolvedValue(ok as never)
    mockedHttp.delete.mockResolvedValue(ok as never)

    await systemApi.getUserList({ pageNum: 1, pageSize: 10 })
    expect(mockedHttp.get).toHaveBeenCalledWith('/system/user/list', { pageNum: 1, pageSize: 10 })

    await systemApi.createUser({ username: 'new' } as never)
    expect(mockedHttp.post).toHaveBeenCalledWith('/system/user', { username: 'new' })

    await systemApi.updateUser(3, { username: 'edit' } as never)
    expect(mockedHttp.put).toHaveBeenCalledWith('/system/user/3', { username: 'edit' })

    await systemApi.deleteUser(3)
    expect(mockedHttp.delete).toHaveBeenCalledWith('/system/user/3')
  })

  it('动态路由走 request 包装', async () => {
    mockedHttp.request.mockResolvedValue(ok as never)
    await getAsyncRoutes()
    expect(mockedHttp.request).toHaveBeenCalledWith('get', '/get-async-routes')
  })

  it('字典版本与列表走真实接口', async () => {
    mockedHttp.get.mockImplementation(((url: string) =>
      Promise.resolve(
        url === '/dict/version'
          ? { ...ok, data: 'v2' }
          : { ...ok, data: [{ label: '启用', value: 1 }] },
      )) as never)

    await expect(dictApi.getDictVersion('sys_status')).resolves.toBe('v2')
    expect(mockedHttp.get).toHaveBeenCalledWith('/dict/version', { dictType: 'sys_status' })

    const list = await dictApi.getDictWithCache({ dictType: 'sys_status' })
    expect(list).toEqual([{ label: '启用', value: 1 }])
    expect(mockedHttp.get).toHaveBeenCalledWith('/dict/list', { dictType: 'sys_status' })
    expect(setDictCache).toHaveBeenCalledWith('sys_status', list, 'v2')
  })

  it('版本未变且命中缓存时不再请求列表', async () => {
    mockedHttp.get.mockResolvedValue({ ...ok, data: 'v2' } as never)
    vi.mocked(isDictFresh).mockReturnValue(true)
    vi.mocked(getDictCache).mockReturnValue([{ label: '停用', value: 0 }] as never)

    const list = await dictApi.getDictWithCache({ dictType: 'sys_status' })
    expect(list).toEqual([{ label: '停用', value: 0 }])
    expect(mockedHttp.get).not.toHaveBeenCalledWith('/dict/list', expect.anything())
  })

  it('版本号为 undefined 时缓存写入空串', async () => {
    mockedHttp.get.mockImplementation(((url: string) =>
      Promise.resolve(url === '/dict/version' ? { ...ok, data: undefined } : ok)) as never)

    await dictApi.getDictWithCache({ dictType: '' })
    const call = vi.mocked(setDictCache).mock.calls.at(-1)
    expect(call?.[0]).toBe('')
    // 版本号缺失时兜底为空串，避免缓存键里出现 "undefined"
    expect(call?.[2]).toBe('')
  })

  it('上传走 FormData 并把进度换算为百分比', async () => {
    let progressHandler: ((event: { loaded: number; total?: number }) => void) | undefined
    mockedHttp.post.mockImplementation(((_url, _form, config) => {
      progressHandler = (config as { onUploadProgress: typeof progressHandler }).onUploadProgress
      return Promise.resolve(ok)
    }) as never)

    const onProgress = vi.fn()
    const file = new File(['x'], 'a.txt', { type: 'text/plain' })
    await uploadFile(file, onProgress)

    expect(mockedHttp.post).toHaveBeenCalledWith(
      '/file/upload',
      expect.any(FormData),
      expect.anything(),
    )
    progressHandler?.({ loaded: 50, total: 100 })
    expect(onProgress).toHaveBeenCalledWith(50)

    // 没有 total（浏览器不给长度）时不回调，避免 NaN
    progressHandler?.({ loaded: 50 })
    expect(onProgress).toHaveBeenCalledTimes(1)
  })

  it('上传未传进度回调时忽略进度事件', async () => {
    let progressHandler: ((event: { loaded: number; total?: number }) => void) | undefined
    mockedHttp.post.mockImplementation(((_url, _form, config) => {
      progressHandler = (config as { onUploadProgress: typeof progressHandler }).onUploadProgress
      return Promise.resolve(ok)
    }) as never)

    await uploadFile(new File(['x'], 'a.txt'))
    expect(() => progressHandler?.({ loaded: 1, total: 2 })).not.toThrow()
  })
})
