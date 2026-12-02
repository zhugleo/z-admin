<script setup lang="ts">
/**
 * Barcode 用法示例：基础条形码、多种格式切换、样式定制、显示/隐藏数字、下载。
 */
import { ref } from 'vue'
import { Card, Button, Row, Select, InputNumber, Switch, Message } from 'view-ui-plus'
import { Barcode, ReCol } from '@/components'
import type { BarcodeFormat } from '@/components'

const content = ref('ZADMIN2026')
const format = ref<BarcodeFormat>('CODE128')
const lineColor = ref('#000000')
const displayValue = ref(true)
const height = ref(100)
const width = ref(2)

const formatOptions = [
  { value: 'CODE128', label: 'CODE128（常用）' },
  { value: 'CODE39', label: 'CODE39' },
  { value: 'CODE93', label: 'CODE93' },
  { value: 'EAN13', label: 'EAN13' },
  { value: 'EAN8', label: 'EAN8' },
  { value: 'UPC', label: 'UPC' },
  { value: 'ITF14', label: 'ITF14' },
  { value: 'MSI', label: 'MSI' },
  { value: 'codabar', label: 'Codabar' },
]

/** 按格式给出可渲染的示例内容，避免 EAN13 等固定长度格式渲染失败 */
function applyFormatSample(): void {
  switch (format.value) {
    case 'EAN13':
      content.value = '5901234123457'
      break
    case 'EAN8':
      content.value = '96385074'
      break
    case 'UPC':
      content.value = '123456789999'
      break
    case 'ITF14':
      content.value = '15400141288763'
      break
    default:
      content.value = 'ZADMIN2026'
  }
}

function handleRender(dataURL: string): void {
  if (dataURL) Message.success('条形码已生成')
}
</script>

<template>
  <Card title="Barcode 条形码示例" :bordered="false" dis-hover>
    <Row :gutter="16">
      <!-- 基础条形码 + 下载 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="基础条形码" :bordered="true">
          <div class="flex flex-col items-center gap-4">
            <Barcode :value="content" :format="format" @render="handleRender" />
          </div>
        </Card>
      </ReCol>

      <!-- 格式切换 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="格式与内容" :bordered="true">
          <div class="flex flex-col gap-3">
            <div>
              <p class="mb-1">条形码格式</p>
              <Select v-model="format" style="width: 100%">
                <Option
                  v-for="opt in formatOptions"
                  :key="opt.value"
                  :value="opt.value"
                  :label="opt.label"
                >
                  {{ opt.label }}
                </Option>
              </Select>
            </div>
            <div>
              <p class="mb-1">内容</p>
              <input
                v-model="content"
                class="w-full px-2 py-1 border border-border-light rounded"
                placeholder="输入条形码内容"
              />
            </div>
            <Button size="small" @click="applyFormatSample">按格式填充示例内容</Button>
            <p class="text-text-secondary text-xs">
              提示：EAN13 / EAN8 / UPC / ITF14 需固定长度，点击上方按钮自动填充合法内容。
            </p>
          </div>
        </Card>
      </ReCol>

      <!-- 样式定制 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="样式定制" :bordered="true">
          <div class="flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <span>条码高度</span>
              <InputNumber v-model="height" :min="40" :max="200" :step="10" />
            </div>
            <div class="flex items-center justify-between">
              <span>条宽</span>
              <InputNumber v-model="width" :min="1" :max="4" :step="1" />
            </div>
            <div class="flex items-center justify-between">
              <span>线条颜色</span>
              <input v-model="lineColor" type="color" class="w-10 h-8 cursor-pointer border-0" />
            </div>
            <div class="flex items-center justify-between">
              <span>显示数字</span>
              <Switch v-model="displayValue" />
            </div>
            <Barcode
              :value="content"
              :format="format"
              :height="height"
              :width="width"
              :line-color="lineColor"
              :display-value="displayValue"
            />
          </div>
        </Card>
      </ReCol>
    </Row>
    <div class="mt-4 text-text-secondary">当前格式：{{ format }}，内容：{{ content }}</div>
  </Card>
</template>
