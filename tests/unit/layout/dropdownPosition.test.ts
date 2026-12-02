/**
 * 顶部菜单下拉层定位：一级挂下方、嵌套挂右侧，右侧放不下时翻到左边。
 * 这段几何计算决定"三级菜单会不会盖住二级"，必须锁住。
 */
import { describe, expect, it } from 'vitest'
import { resolveDropdownPosition } from '@/layout/components/lay-sidebar/dropdown-position'

const rect = { left: 493, right: 639, top: 0, bottom: 56 }

describe('layout / 顶部菜单下拉定位', () => {
  it('一级菜单挂在触发项下方，左缘对齐', () => {
    expect(
      resolveDropdownPosition(rect, { isRoot: true, width: 160, viewportWidth: 1440 }),
    ).toEqual({
      left: 493,
      top: 56,
    })
  })

  it('嵌套子菜单挂在触发项右侧（顶部贴着标题上沿，最低不小于留白）', () => {
    expect(
      resolveDropdownPosition(rect, { isRoot: false, width: 160, viewportWidth: 1440 }),
    ).toEqual({ left: 639, top: 8 })
  })

  it('右侧放不下时翻到触发项左边', () => {
    const pos = resolveDropdownPosition(rect, { isRoot: false, width: 160, viewportWidth: 700 })
    expect(pos.left).toBe(493 - 160)
  })

  it('计算结果不会小于留白，避免跑出视口左上角', () => {
    const pos = resolveDropdownPosition(
      { left: 2, right: 40, top: 0, bottom: 56 },
      { isRoot: true, width: 200, viewportWidth: 320 },
    )
    expect(pos.left).toBeGreaterThanOrEqual(8)
    expect(pos.top).toBeGreaterThanOrEqual(8)
  })

  it('宽度未知时按 0 处理也不会算出负数', () => {
    const pos = resolveDropdownPosition(rect, { isRoot: true, width: 0, viewportWidth: 1440 })
    expect(pos.left).toBe(493)
    expect(Number.isFinite(pos.left)).toBe(true)
  })
})
