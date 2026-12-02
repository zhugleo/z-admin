<script setup lang="ts">
/**
 * RichEditor 用法示例：编辑模式（工具栏定制 / default·simple 模式）、
 * 仅渲染模式（readonly）、v-model 内容回显。
 */
import { ref } from 'vue'
import { Card, Row, Col, Switch, Message } from 'view-ui-plus'
import { RichEditor } from '@/components'

const html = ref('<p><strong>z-admin</strong> 富文本编辑器示例，支持加粗、列表、表格、图片等。</p>')
const readonly = ref(false)

/** 工具栏定制：默认模式下隐藏视频分组（示例） */
const toolbarConfig = { excludeKeys: ['group-video'] }

/** 简洁模式 + 额外隐藏上传附件 */
const customToolbarConfig = { excludeKeys: ['group-video', 'uploadAttachment'] }

/** 内容变化提示 */
function handleChange(): void {
  Message.success('内容已更新')
}
</script>

<template>
  <Card title="RichEditor 富文本编辑器示例" :bordered="false" dis-hover>
    <Row :gutter="16">
      <!-- 编辑模式：default 全量工具栏 -->
      <Col :span="24">
        <Card title="编辑模式（default 全量工具栏）" :bordered="true">
          <RichEditor
            v-model="html"
            mode="default"
            :toolbar-config="toolbarConfig"
            @change="handleChange"
          />
        </Card>
      </Col>

      <!-- 编辑模式：simple 简洁工具栏 + 定制 -->
      <Col :span="24" class="mt-4">
        <Card title="编辑模式（simple 简洁工具栏，隐藏视频/附件）" :bordered="true">
          <RichEditor
            v-model="html"
            mode="simple"
            :toolbar-config="customToolbarConfig"
            :height="260"
            placeholder="请输入公告内容..."
          />
        </Card>
      </Col>

      <!-- 仅渲染模式 -->
      <Col :span="24" class="mt-4">
        <Card title="仅渲染模式（readonly）" :bordered="true">
          <div class="flex items-center gap-2 mb-3">
            <span>切换到只读预览</span>
            <Switch v-model="readonly" />
          </div>
          <RichEditor v-model="html" :readonly="readonly" />
        </Card>
      </Col>
    </Row>

    <div class="mt-4 text-text-secondary break-all">当前 HTML：{{ html }}</div>
  </Card>
</template>
