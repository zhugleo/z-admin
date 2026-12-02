/**
 * 颜色工具：主色梯度计算。纯函数，覆盖 3 位/6 位十六进制与非法输入。
 */
import { describe, expect, it } from 'vitest'
import { darken, lighten } from '@/layout/hooks/color'

describe('layout / 颜色工具', () => {
  it('lighten 向白色混合，level=0 保持原色', () => {
    expect(lighten('#000000', 0)).toBe('#000000')
    expect(lighten('#001428', 0.5)).toBe('#808a94')
  })

  it('darken 向黑色混合，level=0 保持原色', () => {
    expect(darken('#ffffff', 0)).toBe('#ffffff')
    expect(darken('#4091f7', 0.5)).toBe('#20497c')
  })

  it('支持 3 位缩写与省略 # 的写法', () => {
    expect(lighten('#fff', 0)).toBe('#ffffff')
    expect(darken('f00', 0)).toBe('#ff0000')
  })

  it('非法输入回退为黑色', () => {
    expect(lighten('#zzz', 0)).toBe('#000000')
    expect(darken('not-a-color', 0)).toBe('#000000')
  })

  it('level 越界时结果被夹在 0-255 之间', () => {
    expect(lighten('#000000', 2)).toBe('#ffffff')
    expect(darken('#ffffff', 2)).toBe('#000000')
  })
})
