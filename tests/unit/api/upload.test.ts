import { beforeEach, describe, expect, it } from 'vitest'
import { uploadFile } from '@/api/upload'
import { resetMockUpload } from '../../../mock/upload'

/** 测试环境 USE_MOCK=true，api 函数直连 mock 分支，验证上传契约端到端零偏差 */
describe('api/upload（mock 分支契约验证）', () => {
  beforeEach(() => resetMockUpload())

  function makeFile(name: string): File {
    return new File(['mock-content'], name, { type: 'text/plain' })
  }

  it('uploadFile 返回 UploadResult 契约字段（fileId/fileName/url/size）', async () => {
    const file = makeFile('a.txt')
    const res = await uploadFile(file)

    expect(res.code).toBe(200)
    expect(res.data.fileId).toBe('mock-file-1')
    expect(res.data.fileName).toBe('a.txt')
    expect(res.data.url).toContain('a.txt')
    expect(res.data.size).toBe(file.size)
  })

  it('uploadFile 进度回调从 25 递增到 100', async () => {
    const percents: number[] = []
    await uploadFile(makeFile('b.txt'), percent => percents.push(percent))
    expect(percents[0]).toBe(25)
    expect(percents[percents.length - 1]).toBe(100)
    expect(percents.every((p, i) => i === 0 || p > percents[i - 1] || p === 100)).toBe(true)
  })

  it('连续上传 fileId 自增', async () => {
    const first = await uploadFile(makeFile('c.txt'))
    const second = await uploadFile(makeFile('d.txt'))
    expect(first.data.fileId).toBe('mock-file-1')
    expect(second.data.fileId).toBe('mock-file-2')
  })
})
