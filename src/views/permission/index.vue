<script setup lang="ts">
/**
 * 权限演示页（P3 T8）
 *
 * 三种用法对照演示：
 * 1. 指令：v-perms（账号数据式，随切角色实时显隐）/ v-auth（路由声明式，读 meta.auths）；
 * 2. 组件：RePerms / ReAuth（renderless 包裹，不产生额外 DOM）；
 * 3. 函数：hasPerms / hasAuth 在 computed getter 中调用，切角色后自动重求值。
 *
 * 切角色：改写 userStore 的 roles / permissions 后调用 initRouter()——
 * 命中本地缓存不重复请求，动态菜单按新角色实时重过滤
 * （mock 数据中「系统管理 → 角色管理」meta.roles 仅含 admin，访客切换后菜单消失）。
 */
import { computed, ref } from 'vue'
import { Button, Divider, Tag } from 'view-ui-plus'
import { useUserStore } from '@/store/modules/user'
import { usePermission } from '@/router/usePermission'
import { initRouter } from '@/router'
import { ReAuth, RePerms } from '@/components'

defineOptions({ name: 'PermissionDemo' })

/** 演示角色档案（超管含 "*:*:*" 通配码，验证匹配引擎的通配放行语义） */
const roleProfiles = [
  {
    key: 'admin',
    label: '管理员 admin',
    roles: ['admin'],
    permissions: ['permission:page:view', 'permission:btn:add', 'permission:btn:edit'],
  },
  {
    key: 'viewer',
    label: '访客 viewer',
    roles: ['viewer'],
    permissions: ['permission:page:view'],
  },
  {
    key: 'super',
    label: '超管 *:*:*',
    roles: ['*:*:*'],
    permissions: ['*:*:*'],
  },
] as const

type RoleKey = (typeof roleProfiles)[number]['key']

const userStore = useUserStore()
const { hasAuth, hasPerms } = usePermission()

const currentRole = ref<RoleKey>('admin')
const switching = ref(false)

/** 函数式用法：必须在 computed getter 中调用以建立响应式依赖 */
const canAdd = computed(() => hasPerms('permission:btn:add'))
const canEdit = computed(() => hasPerms('permission:btn:edit'))
const canAddAndEdit = computed(() => hasPerms(['permission:btn:add', 'permission:btn:edit']))
const routeDeclared = computed(() => hasAuth('permission:btn:add'))

/** 切角色：写入新身份后重算动态菜单（initRouter 进行中防重，命中缓存零请求） */
async function switchRole(role: RoleKey): Promise<void> {
  if (switching.value || currentRole.value === role) return
  switching.value = true
  try {
    const profile = roleProfiles.find(item => item.key === role)
    if (!profile) return
    userStore.setRoles([...profile.roles])
    userStore.setPermissions([...profile.permissions])
    currentRole.value = role
    await initRouter()
  } finally {
    switching.value = false
  }
}
</script>

<template>
  <div>
    <h2 class="text-lg font-semibold">权限演示：角色切换 + 三种用法</h2>
    <p class="mt-1 text-sm text-text-secondary">
      切换角色后按钮显隐实时变化；左侧动态菜单按新角色重新过滤 （「系统管理 → 角色管理」meta.roles
      仅含 admin，访客视角从菜单消失，直链访问会被守卫拦截到 403）。
    </p>

    <Divider size="small" orientation="left">角色切换</Divider>
    <div class="flex items-center">
      <Button
        v-for="item in roleProfiles"
        :key="item.key"
        class="mr-2"
        :type="currentRole === item.key ? 'primary' : 'default'"
        :disabled="switching"
        @click="switchRole(item.key)"
      >
        {{ item.label }}
      </Button>
      <Tag v-if="switching" color="default">菜单重算中…</Tag>
    </div>
    <div class="mt-3 text-xs text-text-secondary">
      当前 roles：<Tag v-for="role in userStore.roles" :key="role">{{ role }}</Tag>
      当前 permissions：
      <Tag v-for="perm in userStore.permissions" :key="perm" color="blue">{{ perm }}</Tag>
    </div>

    <Divider size="small" orientation="left">一、指令用法</Divider>
    <div class="flex flex-wrap items-center gap-x-2 gap-y-2">
      <Button v-perms="'permission:btn:add'" type="primary">v-perms 单值：新增</Button>
      <Button v-perms="['permission:btn:add', 'permission:btn:edit']">
        v-perms 数组 AND：新增并编辑
      </Button>
      <Button v-auth="'permission:btn:add'" type="warning">
        v-auth 路由声明式（读 meta.auths，与账号无关，各角色均可见）
      </Button>
    </div>

    <Divider size="small" orientation="left">二、组件用法（RePerms / ReAuth）</Divider>
    <div class="flex flex-wrap items-center gap-x-2 gap-y-2">
      <RePerms :value="'permission:btn:add'">
        <Tag color="success">RePerms 包裹：仅持有 permission:btn:add 时渲染</Tag>
      </RePerms>
      <RePerms :value="['permission:btn:add', 'permission:btn:edit']">
        <Tag color="success">RePerms 数组 AND：新增且编辑</Tag>
      </RePerms>
      <ReAuth :value="['permission:page:view', 'permission:btn:add']">
        <Tag color="warning">ReAuth 包裹：meta.auths AND 语义（与账号无关）</Tag>
      </ReAuth>
    </div>

    <Divider size="small" orientation="left">三、函数用法（computed + hasAuth / hasPerms）</Divider>
    <ul class="list-disc pl-6 text-sm leading-7">
      <li>
        hasPerms('permission:btn:add') →
        <Tag :color="canAdd ? 'success' : 'error'">{{ canAdd ? '有权限' : '无权限' }}</Tag>
      </li>
      <li>
        hasPerms('permission:btn:edit') →
        <Tag :color="canEdit ? 'success' : 'error'">{{ canEdit ? '有权限' : '无权限' }}</Tag>
      </li>
      <li>
        hasPerms(['permission:btn:add', 'permission:btn:edit']) →
        <Tag :color="canAddAndEdit ? 'success' : 'error'">
          {{ canAddAndEdit ? '有权限' : '无权限' }}
        </Tag>
      </li>
      <li>
        hasAuth('permission:btn:add')（读当前路由 meta.auths）→
        <Tag :color="routeDeclared ? 'success' : 'error'">
          {{ routeDeclared ? '有权限' : '无权限' }}
        </Tag>
      </li>
    </ul>
  </div>
</template>
