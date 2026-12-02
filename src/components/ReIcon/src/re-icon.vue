<script setup lang="ts">
/**
 * 统一图标渲染器 —— 全站唯一的图标出口。
 *
 * 优先级：view-ui-plus 字体图标（与 UI 库同风格）> 内置/编译期 SVG > Iconify > iconfont。
 * 模板里禁止再直接写 svg 标签，一律走本组件（ESLint 已配置拦截）。
 */
import { computed, nextTick, onMounted, ref, watch, type Component } from 'vue'
import { parseIcon } from './resolver'
import { getLocalIcon } from './local'
import { getIconifyIcon, isRemoteEnabled, loadRemoteIcon } from './iconify'
import { parseSvgContent, type SvgContent } from './svg'

defineOptions({ name: 'ReIcon' })

const props = withDefaults(
  defineProps<{
    /** 图标写法（见 resolver 协议）或构建期编译的 SVG 组件 */
    icon?: string | Component
    /** 直接渲染 SVG 源码（仅接受可信来源，内部会清洗） */
    svg?: string
    /** SVG 地址（同源静态资源或允许跨域的资源） */
    src?: string
    /** 尺寸：数字按 px，字符串原样（如 '1em'） */
    size?: number | string
    /** 颜色，缺省跟随 currentColor，主题切换自动生效 */
    color?: string
    /** 旋转（加载态） */
    spin?: boolean
    /** 无图标时的兜底：不渲染 / 首字 / 圆点 */
    fallback?: 'none' | 'text' | 'dot'
    /** fallback=text 时的文字来源 */
    fallbackText?: string
  }>(),
  {
    icon: '',
    svg: '',
    src: '',
    size: 16,
    color: '',
    spin: false,
    fallback: 'none',
    fallbackText: '',
  },
)

const parsed = computed(() => parseIcon(props.icon))
/** 尺寸：属性用原值（svg 的 width/height 接受数字），样式用带单位的 CSS 值 */
const sizeAttr = computed(() => props.size)
const sizeCss = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size))
const rootStyle = computed(() => ({ fontSize: sizeCss.value, color: props.color || undefined }))

/** fallback 占位按图标尺寸的 2/3 取字号，与图标观感对齐 */
const fallbackStyle = computed(() => ({
  color: props.color || undefined,
  width: sizeCss.value,
  height: sizeCss.value,
  fontSize: typeof props.size === 'number' ? `${Math.round(props.size * 0.66)}px` : '12px',
}))

const glyph = computed(() => {
  if (props.fallback === 'dot') return '·'
  const text = props.fallbackText.trim()
  return text ? text.charAt(0).toUpperCase() : '·'
})

/** src / 远程 iconify 的异步结果 */
const asyncContent = ref<SvgContent | null>(null)
const srcContent = ref<SvgContent | null>(null)
let requestToken = 0

const localContent = computed(() =>
  parsed.value.kind === 'local' ? getLocalIcon(parsed.value.name) : null,
)

const iconifyContent = computed<SvgContent | null>(() => {
  if (parsed.value.kind !== 'iconify') return null
  const hit = getIconifyIcon(parsed.value.prefix, parsed.value.name)
  return hit ? { viewBox: `0 0 ${hit.width} ${hit.height}`, body: hit.body } : null
})

/** 最终用于渲染的 SVG 内容：显式 svg > src > 内置集 > iconify（含远程） */
const resolvedSvg = computed<SvgContent | null>(() => {
  if (props.svg) return parseSvgContent(props.svg)
  if (props.src) return srcContent.value
  return localContent.value ?? iconifyContent.value ?? asyncContent.value
})

watch(
  () => [props.src, parsed.value.kind, parsed.value.prefix, parsed.value.name] as const,
  async () => {
    const token = ++requestToken
    srcContent.value = null
    asyncContent.value = null

    if (props.src) {
      const raw = await fetch(props.src)
        .then(response => (response.ok ? response.text() : ''))
        .catch(() => '')
      if (token === requestToken) srcContent.value = parseSvgContent(raw)
      return
    }

    if (parsed.value.kind === 'iconify' && !iconifyContent.value && isRemoteEnabled()) {
      const content = await loadRemoteIcon(parsed.value.prefix, parsed.value.name)
      if (token === requestToken) asyncContent.value = content
    }
  },
  { immediate: true },
)

/**
 * view-ui-plus 的图标名无法静态校验，DEV 下按渲染后的 ::before 字形兜底探测，
 * 名字写错时给出明确告警（测试环境跳过，jsdom 不实现伪元素样式）。
 */
const ivuEl = ref<{ $el?: Element } | Element | null>(null)
function warnMissingIvuGlyph(): void {
  // 模板 ref 挂在组件上时拿到的是组件实例而非 DOM，必须取 $el 才能喂给 getComputedStyle
  const target = ivuEl.value
  const el = target instanceof Element ? target : target?.$el
  if (!el || !import.meta.env.DEV || import.meta.env.MODE === 'test') return
  const content = getComputedStyle(el, '::before').content
  if (!content || content === 'none' || content === 'normal' || content === '""') {
    console.warn(`[ReIcon] view-ui-plus 未找到图标 "${parsed.value.name}"，请对照 ivu-icon-* 类名`)
  }
}

onMounted(() => {
  if (parsed.value.kind === 'none' && parsed.value.raw) {
    console.warn(`[ReIcon] 无法识别图标 "${parsed.value.raw}"，请检查来源前缀或改用组件传入`)
  }
  void nextTick(warnMissingIvuGlyph)
})

watch(
  () => parsed.value.name,
  () => {
    if (parsed.value.kind === 'ivu') void nextTick(warnMissingIvuGlyph)
  },
)
</script>

<template>
  <component
    :is="parsed.component"
    v-if="parsed.kind === 'component' && parsed.component"
    class="re-icon inline-flex flex-none items-center justify-center leading-none"
    :class="{ 'is-spin': spin }"
    :style="rootStyle"
  ></component>
  <Icon
    v-else-if="parsed.kind === 'ivu' && parsed.name"
    ref="ivuEl"
    :type="parsed.name"
    :color="color || undefined"
    class="re-icon inline-flex flex-none items-center justify-center leading-none"
    :class="{ 'is-spin': spin }"
    :style="rootStyle"
  ></Icon>
  <i
    v-else-if="parsed.kind === 'iconfont' && parsed.name"
    class="iconfont re-icon inline-flex flex-none items-center justify-center leading-none"
    :class="[`icon-${parsed.name}`, { 'is-spin': spin }]"
    :style="rootStyle"
  ></i>
  <svg
    v-else-if="parsed.kind === 'sprite' && parsed.name"
    class="re-icon inline-flex flex-none items-center justify-center leading-none"
    :width="sizeAttr"
    :height="sizeAttr"
    :style="rootStyle"
    aria-hidden="true"
  >
    <use :href="`#${parsed.name}`"></use>
  </svg>
  <!-- 图标内容来自工程内资源或已清洗的 SVG 字符串，此处是唯一的 v-html 注入点 -->
  <!-- eslint-disable vue/no-v-html -->
  <svg
    v-else-if="resolvedSvg"
    class="re-icon inline-flex flex-none items-center justify-center leading-none"
    :class="{ 'is-spin': spin }"
    :viewBox="resolvedSvg.viewBox"
    :width="sizeAttr"
    :height="sizeAttr"
    :style="rootStyle"
    aria-hidden="true"
    v-html="resolvedSvg.body"
  ></svg>
  <!-- eslint-enable vue/no-v-html -->
  <!-- 占位块与 MenuIcon 保持一致：描边 + currentColor，避免在彩色/反白底上变成白底白字 -->
  <span
    v-else-if="fallback !== 'none'"
    class="re-icon re-icon--fallback inline-flex flex-none items-center justify-center rounded-md border border-current/40 bg-current/10 font-medium leading-none"
    :style="fallbackStyle"
  >
    {{ glyph }}
  </span>
</template>

<style scoped>
/* 盒模型与排版已由模板上的 Tailwind 工具类承载。
   仅保留旋转动画：keyframes 与 animation 无法用工具类表达（需按 spin 开关挂类）。 */
.re-icon.is-spin {
  animation: re-icon-spin 0.9s linear infinite;
}

@keyframes re-icon-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
