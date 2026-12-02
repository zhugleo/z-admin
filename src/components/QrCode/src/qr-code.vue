<script setup lang="ts">
/**
 * QrCode：二维码组件（base 层，不依赖 UI 库）。
 * 生成走 qrcode 的 toDataURL，用 <img> 展示（jsdom 单测友好）。
 * logo 采用 DOM 叠加 + canvas 合成两条路径：展示层叠加 logo，导出/下载用合成图。
 */
import { computed, onMounted, ref, watch } from 'vue'
import QRCode from 'qrcode'
import type { QrCodeProps } from './types'

defineOptions({ name: 'QrCode' })

const props = withDefaults(defineProps<QrCodeProps>(), {
  value: '',
  size: 200,
  level: 'M',
  fgColor: '#000000',
  bgColor: '#ffffff',
  margin: 1,
  logo: undefined,
  logoSize: 0.2,
  logoRadius: 4,
  disabled: false,
  disabledText: '已失效',
})

const emit = defineEmits<{
  click: [event: MouseEvent]
  render: [dataURL: string]
}>()

/** 原始二维码 dataURL（不含 logo），供 <img> 展示 */
const rawUrl = ref('')
/** 含 logo 的合成 dataURL，供 toDataURL / download 使用 */
const displayUrl = ref('')

/** logo 实际渲染边长（px）：<=1 视为二维码边长占比，>1 视为像素 */
const logoPx = computed(() => {
  const s = props.logoSize
  return s <= 1 ? Math.round(props.size * s) : Math.round(s)
})

const containerStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))

const imgStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
}))

const logoStyle = computed(() => ({
  width: `${logoPx.value}px`,
  height: `${logoPx.value}px`,
  borderRadius: `${Math.max(0, props.logoRadius)}px`,
  backgroundColor: '#ffffff',
  objectFit: 'contain' as const,
}))

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('二维码 logo 加载失败'))
    img.src = src
  })
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/** 将 logo 合成到二维码中间，返回合成后的 dataURL；合成失败时退回原始图 */
async function composeLogo(base: string): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = props.size
  canvas.height = props.size
  const ctx = canvas.getContext('2d')
  if (!ctx) return base

  try {
    const [baseImg, logoImg] = await Promise.all([loadImage(base), loadImage(props.logo ?? '')])
    ctx.drawImage(baseImg, 0, 0, props.size, props.size)

    const len = logoPx.value
    const x = (props.size - len) / 2
    const y = (props.size - len) / 2
    // 白色圆角底，避免 logo 与码点混叠
    roundRectPath(ctx, x, y, len, len, Math.max(0, props.logoRadius))
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.clip()
    ctx.drawImage(logoImg, x, y, len, len)
    return canvas.toDataURL('image/png')
  } catch {
    return base
  }
}

/** 生成二维码（含可选的 logo 合成） */
async function generate(): Promise<string> {
  const url = await QRCode.toDataURL(props.value, {
    width: props.size,
    margin: props.margin,
    errorCorrectionLevel: props.level,
    color: { dark: props.fgColor, light: props.bgColor },
  })
  rawUrl.value = url
  displayUrl.value = url
  emit('render', url)

  if (props.logo) {
    void composeLogo(url).then(composed => {
      displayUrl.value = composed
      emit('render', composed)
    })
  }
  return url
}

/** 返回当前二维码 dataURL（含 logo 时为合成图，合成未完成时退回原始图） */
async function toDataURL(): Promise<string> {
  return displayUrl.value
}

/** 触发浏览器下载当前二维码图片 */
function download(filename?: string): void {
  const a = document.createElement('a')
  a.href = displayUrl.value
  a.download = filename ?? `qrcode-${Date.now()}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

/** disabled 时不触发 click */
function handleClick(event: MouseEvent): void {
  if (props.disabled) return
  emit('click', event)
}

onMounted(() => {
  void generate()
})

watch(
  () => [props.value, props.size, props.level, props.fgColor, props.bgColor, props.margin],
  () => {
    void generate()
  },
)

defineExpose({ toDataURL, download })
</script>

<template>
  <div
    class="qrcode relative inline-flex"
    :class="{ 'qrcode--disabled cursor-not-allowed': disabled }"
    :style="containerStyle"
    @click="handleClick"
  >
    <img v-if="rawUrl" class="block select-none" :src="rawUrl" :style="imgStyle" alt="二维码" />
    <img
      v-if="logo && !disabled"
      class="qrcode__logo absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      :src="logo"
      :style="logoStyle"
      alt="二维码 logo"
    />
    <div
      v-if="disabled"
      class="qrcode__mask absolute inset-0 flex items-center justify-center bg-bg-mask"
    >
      <span class="qrcode__mask-text text-sm font-medium text-white">{{ disabledText }}</span>
    </div>
  </div>
</template>
