<script setup lang="ts">
/**
 * Barcode：条形码组件（base 层，不依赖 UI 库）。
 * 生成走 jsbarcode 渲染到 <svg>，SVG 缩放清晰且单测友好；
 * 提供 toDataURL / download 导出能力。
 */
import { onMounted, ref, watch } from 'vue'
import JsBarcode from 'jsbarcode'
import type { BarcodeProps } from './types'

defineOptions({ name: 'Barcode' })

const props = withDefaults(defineProps<BarcodeProps>(), {
  value: '',
  format: 'CODE128',
  width: 2,
  height: 100,
  displayValue: true,
  lineColor: '#000000',
  background: '#ffffff',
  font: 'monospace',
  fontOptions: '',
  fontSize: 20,
  textAlign: 'center',
  textMargin: 2,
  margin: 10,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
  render: [dataURL: string]
}>()

const svgRef = ref<SVGSVGElement | null>(null)

/** 序列化当前 SVG 为 dataURL */
function toDataURL(): string {
  const el = svgRef.value
  if (!el) return ''
  const xml = new XMLSerializer().serializeToString(el)
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`
}

/** 渲染条形码；value 对当前 format 非法（如 EAN13 长度不符）时清空画布避免崩溃 */
function renderBarcode(): void {
  const el = svgRef.value
  if (!el) return
  try {
    JsBarcode(el, props.value, {
      format: props.format,
      width: props.width,
      height: props.height,
      displayValue: props.displayValue,
      lineColor: props.lineColor,
      background: props.background,
      font: props.font,
      fontOptions: props.fontOptions,
      fontSize: props.fontSize,
      textAlign: props.textAlign,
      textMargin: props.textMargin,
      margin: props.margin,
    })
    emit('render', toDataURL())
  } catch (error) {
    while (el.firstChild) el.removeChild(el.firstChild)
    console.warn('[Barcode] 渲染失败：', error)
    emit('render', '')
  }
}

/** 触发浏览器下载当前条形码 SVG */
function download(filename?: string): void {
  const a = document.createElement('a')
  a.href = toDataURL()
  a.download = filename ?? `barcode-${props.value || 'barcode'}.svg`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function handleClick(event: MouseEvent): void {
  emit('click', event)
}

onMounted(() => {
  renderBarcode()
})

watch(
  () => [
    props.value,
    props.format,
    props.width,
    props.height,
    props.displayValue,
    props.lineColor,
    props.background,
    props.font,
    props.fontOptions,
    props.fontSize,
    props.textAlign,
    props.textMargin,
    props.margin,
  ],
  () => {
    renderBarcode()
  },
)

defineExpose({ toDataURL, download })
</script>

<template>
  <div class="barcode inline-block" @click="handleClick">
    <!-- eslint-disable vue/no-restricted-html-elements -- 条形码渲染 SVG，非图标场景 -->
    <svg ref="svgRef" class="barcode__svg block" role="img" :aria-label="`barcode: ${value}`"></svg>
    <!-- eslint-enable vue/no-restricted-html-elements -->
  </div>
</template>
