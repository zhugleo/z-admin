/**
 * 业务组件统一出口（docs/guide/contract.md §6 注册模式）。
 *
 * - 全量注册：import Components from '@/components'; app.use(Components)
 * - 按需引入：import { ProTable, ProForm } from '@/components'; app.use(ProTable)
 */
import type { App, Plugin } from 'vue'
import ReAuthComponent from './ReAuth'
import RePermsComponent from './RePerms'
import ReTableToolbarComponent from './ReTableToolbar'
import ProTableComponent from './ProTable'
import ProFormComponent from './ProForm'
import DetailPageComponent from './DetailPage'
import UploadComponent from './Upload'
import DictSelectComponent from './DictSelect'
import ReAvatarComponent from './ReAvatar'
import SystemLogoComponent from './SystemLogo'
import ReIconComponent from './ReIcon'
import ReColComponent from './ReCol'
import QrCodeComponent from './QrCode'
import BarcodeComponent from './Barcode'
import RichEditorComponent from './RichEditor'

export { ReAuthComponent as ReAuth } from './ReAuth'
export { RePermsComponent as RePerms } from './RePerms'
export { ReTableToolbarComponent as ReTableToolbar } from './ReTableToolbar'
export { ProTableComponent as ProTable } from './ProTable'
export { ProFormComponent as ProForm } from './ProForm'
export { DetailPageComponent as DetailPage } from './DetailPage'
export { UploadComponent as Upload } from './Upload'
export { DictSelectComponent as DictSelect } from './DictSelect'
export { ReAvatarComponent as ReAvatar } from './ReAvatar'
export { SystemLogoComponent as SystemLogo } from './SystemLogo'
export { ReIconComponent as ReIcon } from './ReIcon'
export { ReColComponent as ReCol } from './ReCol'
export { QrCodeComponent as QrCode } from './QrCode'
export { BarcodeComponent as Barcode } from './Barcode'
export { RichEditorComponent as RichEditor } from './RichEditor'
// 图标来源解析与离线图标集注册（业务侧动态图标 / 后端下发图标时使用）
export { parseIcon, hasIcon, localIconNames, addIconifyCollection } from './ReIcon'
export type { IconKind, ParsedIcon, IconifyCollection } from './ReIcon'

// 组件实例 / props 契约类型按需导出
export type {
  ProTableInstance,
  ProTableProps,
  ProTableSearchConfig,
  ProTableSortPayload,
} from './ProTable'
export type { ProFormInstance, ProFormPayload, ProFormProps } from './ProForm'
export type {
  DetailPageInstance,
  DetailPageProps,
  DetailItem,
  DetailRenderContext,
} from './DetailPage'
export type { UploadInstance, UploadProps, UploadFileItem, UploadRequest } from './Upload'
export type { DictSelectInstance, DictSelectProps, DictSelectValue } from './DictSelect'
export type {
  ReTableToolbarInstance,
  ReTableToolbarProps,
  TableBarSnapshot,
  TableDensity,
} from './ReTableToolbar'
export type { QrCodeInstance, QrCodeProps, QrCodeLevel } from './QrCode'
export type { BarcodeInstance, BarcodeProps, BarcodeFormat } from './Barcode'
export type { RichEditorInstance, RichEditorProps, RichEditorMode } from './RichEditor'
export type { ReColProps, ReColResponsive, ReColResponsiveConfig } from './ReCol'

// 共享基建对外导出（composable + withInstall + dictLoader + renderContent）
export * from './shared'

/** 全量注册清单 */
const componentList: Plugin[] = [
  ReAuthComponent,
  RePermsComponent,
  ReTableToolbarComponent,
  ProTableComponent,
  ProFormComponent,
  DetailPageComponent,
  UploadComponent,
  DictSelectComponent,
  ReAvatarComponent,
  SystemLogoComponent,
  ReIconComponent,
  ReColComponent,
  QrCodeComponent,
  BarcodeComponent,
  RichEditorComponent,
]

/** 全量注册插件：app.use(Components) 一次注册全部业务组件 */
const Components: Plugin = {
  install(app: App): void {
    componentList.forEach(comp => app.use(comp))
  },
}

export default Components
