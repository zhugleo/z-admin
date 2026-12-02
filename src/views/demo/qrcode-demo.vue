<script setup lang="ts">
/**
 * QrCode 用法示例：基础二维码、自定义样式（颜色/大小/纠错级别）、
 * logo 叠加、失效状态、下载、点击事件。
 */
import { ref } from 'vue'
import { Card, Button, Row, InputNumber, Message, Switch } from 'view-ui-plus'
import { QrCode, ReCol } from '@/components'

const content = ref('https://example.com/z-admin')
const size = ref(200)
const fgColor = ref('#17110E')
const bgColor = ref('#ffffff')
const level = ref<'L' | 'M' | 'Q' | 'H'>('M')

const logoValue = ref('https://file.iviewui.com/images/image-demo-1.jpg')
const showLogo = ref(true)
const disabled = ref(false)

/** 点击事件：非失效态点击提示 */
function handleClick(): void {
  Message.success('点击了二维码')
}

/** 下载当前二维码（引用基础示例实例的 download） */
function handleDownload(): void {
  Message.info('请点击基础示例卡片内的下载按钮，或调用实例 download() 方法')
}
</script>

<template>
  <Card title="QrCode 二维码示例" :bordered="false" dis-hover>
    <Row :gutter="16">
      <!-- 基础二维码 + 下载 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="基础二维码" :bordered="true">
          <div class="flex flex-col items-center gap-4">
            <QrCode :value="content" :size="200" @click="handleClick" />
            <Button type="primary" @click="handleDownload">下载提示</Button>
          </div>
        </Card>
      </ReCol>

      <!-- 自定义样式 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="自定义样式" :bordered="true">
          <div class="flex flex-col items-center gap-4">
            <QrCode
              :value="content"
              :size="size"
              :level="level"
              :fg-color="fgColor"
              :bg-color="bgColor"
            />
            <div class="flex flex-col gap-2 w-full">
              <div class="flex items-center justify-between">
                <span>尺寸</span>
                <InputNumber v-model="size" :min="80" :max="360" :step="20" />
              </div>
              <div class="flex items-center justify-between">
                <span>前景色</span>
                <input v-model="fgColor" type="color" class="w-10 h-8 cursor-pointer border-0" />
              </div>
              <div class="flex items-center justify-between">
                <span>纠错级别</span>
                <div class="flex gap-1">
                  <Button
                    size="small"
                    :type="level === 'L' ? 'primary' : 'default'"
                    @click="level = 'L'"
                    >L</Button
                  >
                  <Button
                    size="small"
                    :type="level === 'M' ? 'primary' : 'default'"
                    @click="level = 'M'"
                    >M</Button
                  >
                  <Button
                    size="small"
                    :type="level === 'Q' ? 'primary' : 'default'"
                    @click="level = 'Q'"
                    >Q</Button
                  >
                  <Button
                    size="small"
                    :type="level === 'H' ? 'primary' : 'default'"
                    @click="level = 'H'"
                    >H</Button
                  >
                </div>
              </div>
            </div>
          </div>
        </Card>
      </ReCol>

      <!-- Logo 叠加 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="Logo 二维码" :bordered="true">
          <div class="flex flex-col items-center gap-4">
            <QrCode
              :value="content"
              :size="200"
              :logo="showLogo ? logoValue : undefined"
              :logo-size="0.22"
              :logo-radius="8"
            />
            <div class="flex items-center gap-2">
              <span>显示 Logo</span>
              <Switch v-model="showLogo" />
            </div>
          </div>
        </Card>
      </ReCol>

      <!-- 失效状态 -->
      <ReCol :xs="24" :sm="12" :md="8">
        <Card title="失效状态" :bordered="true">
          <div class="flex flex-col items-center gap-4">
            <QrCode
              :value="content"
              :size="200"
              :disabled="disabled"
              disabled-text="二维码已过期"
            />
            <div class="flex items-center gap-2">
              <span>失效</span>
              <Switch v-model="disabled" />
            </div>
          </div>
        </Card>
      </ReCol>
    </Row>
    <div class="mt-4 text-text-secondary">内容：{{ content }}</div>
  </Card>
</template>
