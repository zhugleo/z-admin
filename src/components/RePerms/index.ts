import { withInstall } from '@/components/shared/withInstall'
import RePerms from './src/re-perms.vue'

/** RePerms：账号数据式权限包裹组件（消费 hasPerms / permissions） */
export const RePermsComponent = withInstall(RePerms, 'RePerms')
export default RePermsComponent
