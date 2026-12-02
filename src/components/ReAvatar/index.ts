/**
 * ReAvatar —— 用户头像组件。
 * 有地址时展示图片；地址为空或加载失败时按用户名回退为文字头像。
 */
import { withInstall } from '@/components/shared/withInstall'
import ReAvatar from './src/re-avatar.vue'

export const ReAvatarComponent = withInstall(ReAvatar, 'ReAvatar')
export default ReAvatarComponent
