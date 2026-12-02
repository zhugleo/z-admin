<script setup lang="ts">
/**
 * DetailPage —— 详情描述列表（组件 B / T10）。
 *
 * 描述列表核心能力（等价通用 Description 组件）：
 * - 描述项 render 函数（返回 string / VNode）与自定义插槽；
 * - 长文本省略 + hover Tooltip 展示完整内容；
 * - iView 24 栅格布局，支持 1-4 列与单项 span。
 */
import { computed, defineComponent } from 'vue'
import { Spin, Row, Col, Ellipsis } from 'view-ui-plus'
import { normalizeRenderResult } from '@/components/shared/renderContent'
import type { DetailPageProps, DetailItem, DetailRenderContext } from './types'

defineOptions({ name: 'DetailPage' })

const props = withDefaults(defineProps<DetailPageProps>(), {
  data: () => ({}),
  items: () => [],
  title: '',
  column: 3,
  gutter: 16,
  layout: 'horizontal',
  loading: false,
  emptyText: '-',
})

/** render 结果渲染器：调用 render 函数并归一化返回值 */
const RenderResult = defineComponent({
  name: 'DetailRenderResult',
  props: {
    render: { type: Function, required: true },
    ctx: { type: null, required: true },
  },
  setup(renderProps) {
    return () => normalizeRenderResult(renderProps.render(renderProps.ctx as DetailRenderContext))
  },
})

/** 按 field 路径取值（支持 a.b） */
function getItemValue(item: DetailItem): unknown {
  const segments = item.field.split('.')
  let current: unknown = props.data
  for (const key of segments) {
    if (current === null || current === undefined) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

/** 展示值：空值占位 */
function displayValue(item: DetailItem): string {
  const value = getItemValue(item)
  if (value === null || value === undefined || value === '') return props.emptyText
  return String(value)
}

/** 每个描述项默认栅格占比 */
const defaultSpan = computed(() => Math.max(1, Math.floor(24 / Math.max(1, props.column))))

function spanOf(item: DetailItem): number {
  return item.span ?? defaultSpan.value
}

function renderContextOf(item: DetailItem, index: number): DetailRenderContext {
  return { value: getItemValue(item), row: props.data, index }
}

defineExpose({
  getData: () => ({ ...props.data }),
})
</script>

<template>
  <div class="re-detail relative min-h-[60px]">
    <!-- view-ui-plus Spin 的默认插槽渲染在 loading 指示器内部（show=false 时整个分支 v-if 掉），
         不能当包裹容器用；fix 模式正确用法是作为绝对定位遮罩置于内容容器内 -->
    <Spin v-if="loading" fix />
    <h4 v-if="title" class="re-detail__title mb-3 text-base font-semibold">{{ title }}</h4>
    <Row :gutter="gutter">
      <Col v-for="(item, index) in items" :key="item.field" :span="spanOf(item)">
        <div
          class="re-detail__item flex py-2"
          :class="[
            `re-detail__item--${layout}`,
            layout === 'vertical' ? 'flex-col gap-1' : 'items-start',
          ]"
        >
          <span
            class="re-detail__term text-text-secondary"
            :class="layout === 'horizontal' ? 'w-30 shrink-0' : ''"
            >{{ item.label }}</span
          >
          <div class="re-detail__value min-w-0 flex-1 break-all">
            <!-- 优先级：render > 具名 slot > 文本（含省略） -->
            <RenderResult
              v-if="item.render"
              :render="item.render"
              :ctx="renderContextOf(item, index)"
            />
            <slot
              v-else-if="item.slot"
              :name="item.slot"
              :value="getItemValue(item)"
              :row="data"
              :index="index"
            />
            <Ellipsis
              v-else-if="item.ellipsis"
              :text="displayValue(item)"
              :tooltip="item.tooltip ?? false"
              transfer
            />
            <template v-else>{{ displayValue(item) }}</template>
          </div>
        </div>
      </Col>
    </Row>
  </div>
</template>
