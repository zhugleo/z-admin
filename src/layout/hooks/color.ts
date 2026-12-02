/**
 * 颜色工具：主色 9 级梯度计算（纯函数，零依赖）。
 *
 * useDataThemeChange 在运行时按 8 套主题的主色生成 `--admin-primary-light-{1..9}`
 * 与 `--admin-primary-dark-{1,2}`，供桥接样式与组件 hover/active 态消费。
 * 自建 lighten/darken 色彩算法，与 tokens.md §6 描述一致。
 */

/** 将 #rgb / #rrggbb 解析为 [r,g,b]，非法输入回退为黑色 */
function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '').trim()
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map(c => c + c)
          .join('')
      : normalized
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [0, 0, 0]
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

/** [r,g,b] 转 #rrggbb（两位补零） */
function rgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map(n =>
        Math.max(0, Math.min(255, Math.round(n)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

/** 向白色混合，level ∈ [0,1]，level 越大越亮 */
export function lighten(color: string, level: number): string {
  const [r, g, b] = hexToRgb(color)
  const keep = 1 - level
  return rgbToHex([r * keep + 255 * level, g * keep + 255 * level, b * keep + 255 * level])
}

/** 向黑色混合，level ∈ [0,1]，level 越大越暗 */
export function darken(color: string, level: number): string {
  const [r, g, b] = hexToRgb(color)
  const keep = 1 - level
  return rgbToHex([r * keep, g * keep, b * keep])
}
