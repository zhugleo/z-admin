/**
 * 数据字典契约再导出
 *
 * 按 ADR 0004 R1（base 层不得依赖 business 层），`DictVO` / `DictQuery`
 * 及映射契约 `DictItemView` / `ToDictItem` 的权威定义放在 base 层
 * `src/types/api.d.ts`，本文件仅面向 `src/api/**` 提供稳定导入路径。
 *
 * 分层约定（ADR 0004，team-lead 裁决）：
 * - 后端语义留在数据层：`DictVO` 的 dictCode / dictType / dictLabel / dictValue
 * - 展示语义留在组件层：组件 B 在 `src/types/components.ts` 定义 `DictItem`
 *   （value / label / disabled / color / children），支持 localOptions 本地选项
 * - 二者由组件 B 在 P3 的 useDictAdapter 按 `ToDictItem` 做转换；
 *   数据层不导出 DictItem 别名，避免两层语义被错误抹平。
 *
 * 字典数据按 `dictCode` 缓存，同一字典只请求一次。
 */
export type { DictVO, DictQuery, DictItemView, ToDictItem } from '@/types/api'
