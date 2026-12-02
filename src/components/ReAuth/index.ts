import { withInstall } from '@/components/shared/withInstall'
import ReAuth from './src/re-auth.vue'

/** ReAuth：路由声明式权限包裹组件（消费 hasAuth / meta.auths） */
export const ReAuthComponent = withInstall(ReAuth, 'ReAuth')
export default ReAuthComponent
