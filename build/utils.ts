import path from 'node:path'

/** 项目根目录 */
export const projectRoot: string = process.cwd()

/** 解析项目内路径 */
export function pathResolve(dir: string): string {
  return path.resolve(projectRoot, dir)
}

/** 将 VITE_ 环境变量字符串规范化为布尔值 */
export function toBool(value: string | undefined, fallback = false): boolean {
  if (value == null || value === '') return fallback
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase())
}
