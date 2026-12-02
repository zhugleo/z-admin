<script setup lang="ts">
/**
 * 指令示例：v-debounce / v-throttle / v-copy / v-longpress
 *
 * 每个卡片都是「真实用法 + 可见反馈」：原始触发次数与实际执行次数分开计数，
 * 复制与长按把结果写进下方的事件日志，方便对照指令行为。
 */
import { ref } from 'vue'
import { Alert, Button, Card, Input, Tag } from 'view-ui-plus'

/** ---- 防抖 ---- */
const keyword = ref('')
/** 模拟请求次数（防抖后只统计真正发出请求的那次） */
const searchCount = ref(0)
const lastSearched = ref('')
const debounceRaw = ref(0)
const debounceDone = ref(0)

/** 输入防抖：停止输入 500ms 后才「发请求」 */
function onSearchDeferred(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  searchCount.value += 1
  lastSearched.value = value || '（空）'
  record(`防抖搜索：${value || '（空）'}`)
}

/** 点击防抖：连点只算最后一次 */
function onDebounceSave(): void {
  debounceDone.value += 1
  record(`防抖保存已提交（第 ${debounceDone.value} 次）`)
}

/** ---- 节流 ---- */
const throttleRaw = ref(0)
const throttleDone = ref(0)

function onThrottleCommit(): void {
  throttleDone.value += 1
  record(`节流提交已执行（第 ${throttleDone.value} 次）`)
}

/** ---- 复制 ---- */
const copySource = ref('z-admin：一行模板就能复制，不用再写 clipboard 样板代码')
const silentCopyCount = ref(0)

const rows = [
  { code: 'Z-2026-0001', name: '华东仓补货单' },
  { code: 'Z-2026-0002', name: '华南仓盘点单' },
]

function onSilentCopy(): void {
  silentCopyCount.value += 1
  record('静默复制成功（未弹提示）')
}

/** ---- 长按 ---- */
const longPressCount = ref(0)
const clickAfterPress = ref(0)

function onLongPressDelete(): void {
  longPressCount.value += 1
  record(`长按触发删除（第 ${longPressCount.value} 次）`)
}

function onPressClick(): void {
  clickAfterPress.value += 1
  record('普通点击（长按成功时这次会被吞掉）')
}

/** ---- 事件日志 ---- */
const logs = ref<string[]>([])

function record(text: string): void {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  logs.value = [`${time}  ${text}`, ...logs.value].slice(0, 8)
}
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-2">
    <Card title="v-debounce · 防抖" :bordered="false" dis-hover>
      <p class="text-sm text-text-secondary">
        连续触发只在停下来之后执行一次：输入框停止输入 500ms 才发请求，按钮连点只提交最后一次。
      </p>

      <div class="mt-4">
        <p class="mb-1 text-sm">输入防抖（停止输入 500ms 后请求）</p>
        <Input
          v-model="keyword"
          v-debounce="{ handler: onSearchDeferred, event: 'input', wait: 500 }"
          placeholder="试着快速输入几个字"
          clearable
        />
        <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-text-secondary">
          <Tag color="primary">输入值：{{ keyword || '（空）' }}</Tag>
          <Tag color="success">请求次数：{{ searchCount }}</Tag>
          <Tag>最后一次请求：{{ lastSearched || '—' }}</Tag>
        </div>
      </div>

      <div class="mt-4">
        <p class="mb-1 text-sm">点击防抖（默认 300ms）</p>
        <div class="flex flex-wrap items-center gap-2">
          <Button v-debounce="onDebounceSave" type="primary" @click="debounceRaw += 1">
            连续点击保存
          </Button>
          <Tag>点击 {{ debounceRaw }} 次</Tag>
          <Tag color="success">实际执行 {{ debounceDone }} 次</Tag>
        </div>
      </div>

      <Alert class="mt-4" type="info" show-icon>
        需要「先响应一次再等待」时加 <code>immediate: true</code>，例如提交按钮防重复提交。
      </Alert>
    </Card>

    <Card title="v-throttle · 节流" :bordered="false" dis-hover>
      <p class="text-sm text-text-secondary">
        固定窗口内最多执行一次：1 秒内无论点多少次，只真正提交一次，窗口结束时补最后一次。
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <Button v-throttle:1000="onThrottleCommit" type="primary" @click="throttleRaw += 1">
          疯狂点击提交
        </Button>
        <Tag>点击 {{ throttleRaw }} 次</Tag>
        <Tag color="success">实际执行 {{ throttleDone }} 次</Tag>
      </div>

      <div class="mt-4 text-sm text-text-secondary">
        <p><code>v-throttle:1000</code> → 窗口 1000ms；</p>
        <p class="mt-1">
          <code>leading: false</code> 窗口起点不执行，适合滚动监听；<code>trailing: false</code>
          窗口末尾不补，适合按下就要响应的连续操作。
        </p>
      </div>

      <Alert class="mt-4" type="success" show-icon>
        一句话区分：防抖是「停下来才执行」，节流是「匀速放行」。搜索框、提交按钮用防抖，滚动加载、拖拽跟随用节流。
      </Alert>
    </Card>

    <Card title="v-copy · 文本复制" :bordered="false" dis-hover>
      <p class="text-sm text-text-secondary">
        点击即复制，默认弹「复制成功」；Clipboard API 不可用时自动降级，内网 http 环境也能用。
      </p>

      <div class="mt-4">
        <p class="mb-1 text-sm">复制输入框内容</p>
        <div class="flex flex-wrap items-center gap-2">
          <Input v-model="copySource" class="max-w-md" />
          <Button v-copy="copySource" type="primary">复制</Button>
          <Button v-copy="{ text: copySource, success: onSilentCopy }" type="primary" ghost>
            静默复制
          </Button>
          <Tag>静默成功 {{ silentCopyCount }} 次</Tag>
        </div>
      </div>

      <div class="mt-4">
        <p class="mb-1 text-sm">列表行复制（自定义提示文案）</p>
        <div class="flex flex-col gap-2">
          <div
            v-for="row in rows"
            :key="row.code"
            class="flex items-center justify-between gap-2 rounded-md border border-border-light px-3 py-2"
          >
            <span class="text-sm">{{ row.name }} · {{ row.code }}</span>
            <Button
              v-copy="{ text: row.code, successText: `已复制单号 ${row.code}` }"
              size="small"
              type="primary"
              ghost
            >
              复制单号
            </Button>
          </div>
        </div>
      </div>

      <div class="mt-4">
        <p class="mb-1 text-sm">不传值 → 复制元素自身文本</p>
        <div class="flex items-center gap-2">
          <span v-copy class="rounded-md bg-bg-hover px-3 py-1 font-mono text-sm">
            pnpm add z-admin
          </span>
          <Button v-copy size="small">复制这行命令</Button>
        </div>
      </div>
    </Card>

    <Card title="v-longpress · 长按" :bordered="false" dis-hover>
      <p class="text-sm text-text-secondary">
        按住 800ms 才触发，松手或拖动超过 10px 取消；触发后紧随的这次点击会被吞掉，
        不会「长按删除」之后又触发一遍「点击编辑」。
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <Button
          v-longpress="{ handler: onLongPressDelete, duration: 800 }"
          type="error"
          ghost
          @click="onPressClick"
        >
          按住 800ms 删除
        </Button>
        <Tag color="error">长按触发 {{ longPressCount }} 次</Tag>
        <Tag>普通点击 {{ clickAfterPress }} 次</Tag>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <p class="text-sm whitespace-nowrap">自定义 1500ms + 容差 20px：</p>
        <Button
          v-longpress:1500="{ handler: onLongPressDelete, tolerance: 20 }"
          type="primary"
          ghost
        >
          按住 1.5s
        </Button>
      </div>

      <Alert class="mt-4" type="warning" show-icon>
        长按适合移动端「删除 / 更多操作」，桌面端请同时保留右键菜单或显式按钮，不要只靠长按。
      </Alert>
    </Card>

    <Card title="事件日志" :bordered="false" dis-hover class="lg:col-span-2">
      <div v-if="logs.length" class="flex flex-col gap-1 font-mono text-xs text-text-secondary">
        <span v-for="(item, index) in logs" :key="index">{{ item }}</span>
      </div>
      <p v-else class="text-sm text-text-secondary">
        操作上方任意示例，这里会显示最近 8 条触发记录。
      </p>
    </Card>
  </div>
</template>
