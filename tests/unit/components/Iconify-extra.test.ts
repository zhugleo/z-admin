/**
 * Iconify 适配层补充分支：非法集合过滤、名称枚举与排序、远程开关、
 * 持久化缓存命中 / 反序列化异常、fetch 各类失败、写缓存异常兜底。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import localforage from 'localforage'
import {
  addIconifyCollection,
  getIconifyIcon,
  iconifyNames,
  isRemoteEnabled,
  loadRemoteIcon,
} from '@/components/ReIcon/src/iconify'

vi.mock('localforage', () => ({
  default: {
    getItem: vi.fn().mockResolvedValue(null),
    setItem: vi.fn().mockResolvedValue(undefined),
  },
}))

const mockedGetItem = vi.mocked(localforage.getItem)
const mockedSetItem = vi.mocked(localforage.setItem)

const SVG_TEXT = '<svg viewBox="0 0 10 10"><path d="M0 0"/></svg>'

function stubFetch(impl: () => Promise<unknown>) {
  const fetchMock = vi.fn(impl)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  mockedGetItem.mockResolvedValue(null)
  mockedSetItem.mockResolvedValue(undefined)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('iconify / 注册表', () => {
  it('非法集合（缺 prefix / 缺 icons）直接忽略', () => {
    const before = iconifyNames().length
    addIconifyCollection({ prefix: '', icons: { a: { body: '<path/>' } } })
    addIconifyCollection({
      prefix: 'broken',
      icons: undefined,
    } as unknown as Parameters<typeof addIconifyCollection>[0])
    expect(iconifyNames()).toHaveLength(before)
    expect(getIconifyIcon('broken', 'a')).toBeNull()
  })

  it('无 body 的图标跳过，合法图标按集合尺寸写入', () => {
    addIconifyCollection({
      prefix: 'testsize',
      width: 32,
      height: 32,
      icons: {
        empty: { body: '' },
        box: { body: '<rect/>' },
        tiny: { body: '<circle/>', width: 12, height: 12 },
      },
    })
    expect(getIconifyIcon('testsize', 'empty')).toBeNull()
    expect(getIconifyIcon('testsize', 'box')).toMatchObject({ width: 32, height: 32 })
    expect(getIconifyIcon('testsize', 'tiny')).toMatchObject({ width: 12, height: 12 })
  })

  it('iconifyNames 按前缀过滤并排序', () => {
    addIconifyCollection({
      prefix: 'sortset',
      icons: {
        beta: { body: '<b/>' },
        alpha: { body: '<a/>' },
      },
    })
    expect(iconifyNames('sortset')).toEqual(['sortset:alpha', 'sortset:beta'])
    expect(iconifyNames('sortset').every(name => name.startsWith('sortset:'))).toBe(true)
  })
})

describe('iconify / 远程开关', () => {
  it('默认关闭；VITE_ICON_REMOTE=true 时开启', () => {
    vi.stubEnv('VITE_ICON_REMOTE', '')
    expect(isRemoteEnabled()).toBe(false)
    vi.stubEnv('VITE_ICON_REMOTE', 'true')
    expect(isRemoteEnabled()).toBe(true)
  })

  it('关闭时 loadRemoteIcon 直接返回 null，不发起请求', async () => {
    vi.stubEnv('VITE_ICON_REMOTE', 'false')
    const fetchMock = stubFetch(() => Promise.resolve({ ok: true, text: () => SVG_TEXT }))
    await expect(loadRemoteIcon('offline', 'dot')).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('iconify / 远程加载', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_ICON_REMOTE', 'true')
  })

  it('本地持久化命中：直接解析缓存，不发起请求', async () => {
    mockedGetItem.mockResolvedValueOnce(SVG_TEXT)
    const fetchMock = stubFetch(() => Promise.resolve({ ok: true, text: () => SVG_TEXT }))

    const content = await loadRemoteIcon('cached', 'house')
    expect(content).toEqual({
      viewBox: '0 0 10 10',
      body: '<path d="M0 0"/>',
    })
    expect(mockedGetItem).toHaveBeenCalledWith('re-icon:cached:house')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('缓存读取异常：回落到请求，成功后写入内存与持久化', async () => {
    mockedGetItem.mockRejectedValueOnce(new Error('idb broken'))
    const fetchMock = stubFetch(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve(SVG_TEXT) }),
    )

    const first = await loadRemoteIcon('fetchok', 'house')
    expect(first?.viewBox).toBe('0 0 10 10')
    expect(fetchMock).toHaveBeenCalledWith('https://api.iconify.design/fetchok/house.svg')
    // 持久化为异步 fire-and-forget，等待其完成
    await vi.waitFor(() =>
      expect(mockedSetItem).toHaveBeenCalledWith('re-icon:fetchok:house', SVG_TEXT),
    )
    // 二次命中内存缓存，不再请求
    await loadRemoteIcon('fetchok', 'house')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('响应非 2xx：返回 null', async () => {
    stubFetch(() => Promise.resolve({ ok: false, text: () => Promise.resolve('') }))
    await expect(loadRemoteIcon('badstatus', 'x')).resolves.toBeNull()
  })

  it('请求异常：返回 null，不抛错', async () => {
    stubFetch(() => Promise.reject(new Error('offline')))
    await expect(loadRemoteIcon('neterr', 'x')).resolves.toBeNull()
  })

  it('响应内容为空：返回 null', async () => {
    stubFetch(() => Promise.resolve({ ok: true, text: () => Promise.resolve('') }))
    await expect(loadRemoteIcon('emptybody', 'x')).resolves.toBeNull()
  })

  it('写入持久化失败：不影响本次返回', async () => {
    mockedSetItem.mockRejectedValueOnce(new Error('quota'))
    stubFetch(() => Promise.resolve({ ok: true, text: () => Promise.resolve(SVG_TEXT) }))

    const content = await loadRemoteIcon('persistfail', 'x')
    expect(content?.body).toContain('path')
  })
})
