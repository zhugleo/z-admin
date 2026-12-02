<script setup lang="ts">
/**
 * 登录页：账号密码登录 + 手机号验证码登录（Mock 环境任意非空账号/验证码均可登录）。
 *
 * 流程：login 获取令牌 → setToken 持久化（cookie + localStorage）→
 * getUserInfo 回填用户态 → 跳转 /welcome（守卫完成动态路由初始化）。
 */
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Button,
  Card,
  Checkbox,
  Form,
  FormItem,
  Input,
  Message,
  TabPane,
  Tabs,
  Tooltip,
} from 'view-ui-plus'
import { storeToRefs } from 'pinia'
import ReIcon from '@/components/ReIcon'
import { getUserInfo, login } from '@/api/user'
import { setToken, type TokenInfo } from '@/utils/auth'
import { useUserStore } from '@/store/modules/user'
import { useSettingsStore } from '@/store/modules/settings'
import SystemLogo from '@/components/SystemLogo'

/** 记住账号的本地存储 key（只记用户名，不记密码） */
const REMEMBER_KEY = 'z-admin-remember-username'
/** accessToken 有效期（毫秒）：24h */
const TOKEN_EXPIRES = 24 * 60 * 60 * 1000

const router = useRouter()
const userStore = useUserStore()
const settingsStore = useSettingsStore()
const { title } = storeToRefs(settingsStore)
/** 登录页标题跟随系统设置，与侧栏/顶栏保持一致 */
const displayTitle = computed(() => title.value || 'z-admin')

/** 当前登录方式，取值与 TabPane 的 name 一致 */
const activeTab = ref<string>('password')
const passwordFormRef = ref<{ validate: () => Promise<boolean> } | null>(null)
const mobileFormRef = ref<{ validate: () => Promise<boolean> } | null>(null)
const loading = ref(false)
const rememberUsername = ref(true)

const passwordForm = reactive({ username: '', password: '' })
const mobileForm = reactive({ phone: '', code: '' })

const passwordRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}
const mobileRules = {
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
}

onMounted(() => {
  const saved = localStorage.getItem(REMEMBER_KEY)
  if (saved) {
    passwordForm.username = saved
    rememberUsername.value = true
  }
})

/** 演示环境没有短信通道，明确告知而不是静默无响应 */
function sendCode(): void {
  Message.info('演示环境：验证码已跳过发送，输入任意验证码即可登录')
}

/** 第三方登录与注册入口未接入，给出明确反馈 */
function notAvailable(name: string): void {
  Message.info(`${name}暂未接入`)
}

/** 登录提交：拿令牌 → 拿用户信息 → 持久化 → 跳首页 */
async function handleSubmit(): Promise<void> {
  if (loading.value) return
  // view-ui-plus Form.validate 以 resolve(false) 表达校验失败（从不 reject）
  const formRef = activeTab.value === 'password' ? passwordFormRef.value : mobileFormRef.value
  const valid = (await formRef?.validate()) ?? true
  if (!valid) return

  const account =
    activeTab.value === 'password'
      ? { username: passwordForm.username, password: passwordForm.password }
      : { username: mobileForm.phone, password: mobileForm.code }

  loading.value = true
  try {
    const { data: tokens } = await login(account)
    if (!tokens?.accessToken) {
      Message.error('登录失败：未获取到访问令牌')
      return
    }
    userStore.setToken(tokens.accessToken)

    const { data: info } = await getUserInfo()
    userStore.setUserInfo(info)

    // 完整令牌信息重新持久化（保证 storage 中 refreshToken / 用户信息一致）
    const tokenInfo: TokenInfo = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expires: Date.now() + TOKEN_EXPIRES,
      ...info,
    }
    setToken(tokenInfo)

    if (activeTab.value === 'password') {
      if (rememberUsername.value) localStorage.setItem(REMEMBER_KEY, passwordForm.username)
      else localStorage.removeItem(REMEMBER_KEY)
    }

    Message.success(`欢迎回来，${info.nickname || info.username}`)
    await router.replace('/welcome')
  } catch {
    Message.error('登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div
    class="login-page relative isolate flex min-h-full w-full items-center justify-center bg-bg-page bg-[url('/login-bg.jpg')] bg-center bg-cover bg-no-repeat px-4 py-10"
  >
    <Card
      :bordered="false"
      class="login-panel login-card w-full max-w-[440px] rounded-lg bg-bg-container shadow-lg"
    >
      <header class="login-header mb-7 text-center">
        <div class="login-header__brand flex items-center justify-center gap-3">
          <SystemLogo :size="38" />
          <h1 class="login-header__title text-[28px] font-bold tracking-[0.5px] text-text-primary">
            {{ displayTitle }}
          </h1>
        </div>
        <p class="login-header__subtitle mt-2.5 text-[13px] text-text-secondary">
          简洁 · 稳定 · 开箱即用的中后台管理系统
        </p>
      </header>

      <Tabs v-model="activeTab" class="login-tabs" :animated="false">
        <TabPane label="账户密码登录" name="password">
          <Form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            class="login-form"
          >
            <FormItem prop="username">
              <Input
                v-model.trim="passwordForm.username"
                size="large"
                prefix="ios-person-outline"
                placeholder="请输入账号"
              />
            </FormItem>
            <FormItem prop="password">
              <Input
                v-model.trim="passwordForm.password"
                size="large"
                type="password"
                password
                prefix="ios-lock-outline"
                placeholder="请输入密码"
                @keyup.enter="handleSubmit"
              />
            </FormItem>
          </Form>
        </TabPane>

        <TabPane label="手机号登录" name="mobile">
          <Form ref="mobileFormRef" :model="mobileForm" :rules="mobileRules" class="login-form">
            <FormItem prop="phone">
              <Input
                v-model.trim="mobileForm.phone"
                size="large"
                prefix="ios-telephone-outline"
                placeholder="请输入手机号"
              />
            </FormItem>
            <FormItem prop="code">
              <Input
                v-model.trim="mobileForm.code"
                size="large"
                prefix="ios-mail-outline"
                placeholder="请输入验证码"
                @keyup.enter="handleSubmit"
              >
                <template #append>
                  <Button class="login-code-btn" @click="sendCode">获取验证码</Button>
                </template>
              </Input>
            </FormItem>
          </Form>
        </TabPane>
      </Tabs>

      <div class="login-extra mt-0.5 mb-[18px] flex items-center justify-between text-[13px]">
        <Checkbox v-model="rememberUsername">自动登录</Checkbox>
        <Button
          type="text"
          class="login-link h-auto border-0 bg-transparent p-0 text-[13px] leading-normal text-primary hover:text-primary-hover hover:underline"
          @click="notAvailable('找回密码')"
          >忘记密码</Button
        >
      </div>

      <Button
        type="primary"
        size="large"
        long
        class="login-submit h-11 text-[15px] tracking-[2px]"
        :loading="loading"
        @click="handleSubmit"
      >
        登 录
      </Button>

      <footer
        class="login-footer mt-6 flex items-center justify-between gap-3 border-t border-border-light pt-[18px] text-[13px] text-text-secondary"
      >
        <div class="login-footer__social flex items-center gap-2.5">
          <span>其他登录方式</span>
          <Tooltip content="微信登录" placement="top">
            <Button
              shape="circle"
              class="login-social"
              aria-label="微信登录"
              @click="notAvailable('微信登录')"
            >
              <ReIcon icon="local/wechat" :size="15" />
            </Button>
          </Tooltip>
          <Tooltip content="钉钉登录" placement="top">
            <Button
              shape="circle"
              class="login-social"
              aria-label="钉钉登录"
              @click="notAvailable('钉钉登录')"
            >
              <ReIcon icon="local/dingtalk" :size="15" />
            </Button>
          </Tooltip>
          <Tooltip content="微博登录" placement="top">
            <Button
              shape="circle"
              class="login-social"
              aria-label="微博登录"
              @click="notAvailable('微博登录')"
            >
              <ReIcon icon="local/weibo" :size="15" />
            </Button>
          </Tooltip>
        </div>
        <Button
          type="text"
          class="login-link h-auto border-0 bg-transparent p-0 text-[13px] leading-normal text-primary hover:text-primary-hover hover:underline"
          @click="notAvailable('注册')"
          >注册账户</Button
        >
      </footer>
    </Card>
  </div>
</template>

<style scoped>
/*
 * 页面骨架、卡片、标题排版、页脚全部走模板上的 Tailwind 工具类。
 * 下面保留的 CSS 只有两类，都不是"布局样式"：
 * 1) 背景光晕 .login-page::before —— 伪元素 + 跟随主色的 color-mix 渐变，工具类无法表达；
 * 2) :deep(.ivu-*) 库内结构改写 —— 卡片内边距、Tabs 居中、输入框配色。
 *    Tailwind 工具类权重 0,1,0 压不过 iView 的组件内部规则，这类覆盖必须留在 CSS
 *    （rules/DESIGN.md §4：不用 Tailwind 随意覆盖组件内部结构，统一在桥接层处理）。
 */

/* 默认背景图：浅色主题直接用，暗色主题叠加半透明遮罩压暗，避免亮底与暗卡片冲突 */
.login-page::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;

  /* 主色光晕跟随主题色，纵向渐变压住图片下缘，避免窄屏只剩一片白 */
  background:
    radial-gradient(
      120% 85% at 82% 90%,
      color-mix(in srgb, var(--color-primary) 18%, transparent),
      transparent 62%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-bg-page) 25%, transparent),
      color-mix(in srgb, var(--color-bg-page) 62%, transparent)
    );
  pointer-events: none;
}
html.dark .login-page::before {
  background:
    radial-gradient(
      120% 85% at 82% 90%,
      color-mix(in srgb, var(--color-primary) 26%, transparent),
      transparent 62%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-bg-page) 82%, transparent),
      color-mix(in srgb, var(--color-bg-page) 94%, transparent)
    );
}

/* 卡片留白由 Card body 承载 */
.login-card :deep(.ivu-card-body) {
  padding: 44px 40px 36px;
}

/* 登录方式走库组件 Tabs，仅调整尺寸与配色以贴合登录框 */
.login-tabs :deep(.ivu-tabs-bar) {
  margin-bottom: 20px;
  border-bottom: 1px solid var(--admin-border-light);
}

/*
 * 登录方式居中：必须让 nav 收缩成内容宽、再由外层文本居中。
 * 库的 ink-bar 位置按「tab.offsetWidth + 16px gutter」从 nav 左端累加，
 * 直接把 nav 撑满并让 tab 在内部居中，bar 不会算入居中留白，会整体左偏。
 */
.login-tabs :deep(.ivu-tabs-nav-scroll) {
  text-align: center;
}
.login-tabs :deep(.ivu-tabs-nav) {
  display: inline-block;
  float: none;
}
.login-tabs :deep(.ivu-tabs-tab) {
  height: auto;
  padding: 0 6px 12px;

  /* 间距必须与库内 gutter 一致（default 尺寸为 16px），否则下划线会累计偏移 */
  margin-right: 16px;
  color: var(--color-text-secondary);
  font-size: 15px;
}
.login-tabs :deep(.ivu-tabs-tab:last-child) {
  margin-right: 0;
}
.login-tabs :deep(.ivu-tabs-tab:hover) {
  color: var(--color-primary);
}
.login-tabs :deep(.ivu-tabs-tab-active) {
  color: var(--color-primary);
  font-weight: 600;
}
.login-tabs :deep(.ivu-tabs-ink-bar) {
  height: 2px;
  border-radius: 2px;
  background: var(--color-primary);
}
.login-tabs :deep(.ivu-tabs-content) {
  padding-top: 0;
}

/* 淡蓝底输入框：亮度由主色与容器背景混合推导，亮/暗主题自动跟随 */
.login-form :deep(.ivu-input) {
  height: 44px;
  border-color: color-mix(in srgb, var(--color-primary) 22%, var(--admin-border-base));
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-bg-container));
  color: var(--color-text-primary);
  font-size: 14px;
  padding-left: 36px;
}
.login-form :deep(.ivu-input:hover),
.login-form :deep(.ivu-input:focus) {
  border-color: var(--color-primary);
  background: var(--color-bg-container);
}
.login-form :deep(.ivu-input-prefix) {
  left: 12px;
  color: var(--color-text-secondary);
}
.login-form :deep(.ivu-input-group-append .ivu-btn) {
  height: 44px;
  border-color: color-mix(in srgb, var(--color-primary) 22%, var(--admin-border-base));
  background: transparent;
  color: var(--color-primary);
}
.login-form :deep(.ivu-form-item) {
  margin-bottom: 18px;
}

/* 圆形图标按钮：库 Button shape="circle"，统一压到 28px 灰底 */
.login-footer__social :deep(.ivu-btn-circle) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--admin-border-light);
  background: var(--admin-bg-active);
  color: var(--color-text-secondary);
}
.login-footer__social :deep(.ivu-btn-circle:hover) {
  border-color: var(--color-primary);
  background: var(--admin-bg-hover);
  color: var(--color-primary);
}
.login-footer__social :deep(.re-icon) {
  color: currentcolor;
}
</style>
