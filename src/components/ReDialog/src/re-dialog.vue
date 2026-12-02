<script setup lang="ts">
/**
 * ReDialog 组件式入口：基于 view-ui-plus Modal 的语义化封装。
 * 命令式入口 openDialog 复用本组件（见 ../index.ts），二者行为一致。
 */
import { computed, useSlots } from 'vue'
import { Modal } from 'view-ui-plus'
import type { ReDialogProps } from './types'

defineOptions({ name: 'ReDialog' })

const props = withDefaults(defineProps<ReDialogProps>(), {
  title: '',
  width: 520,
  fullscreen: false,
  maskClosable: true,
  closable: true,
  hideFooter: false,
  okText: '确定',
  cancelText: '取消',
  content: '',
  closeOnOk: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  ok: []
  cancel: []
}>()

const slots = useSlots()

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})

function handleOk(): void {
  emit('ok')
  if (props.closeOnOk) visible.value = false
}

function handleCancel(): void {
  emit('cancel')
  visible.value = false
}
</script>

<template>
  <Modal
    v-model="visible"
    class="re-dialog"
    :title="title"
    :width="width"
    :fullscreen="fullscreen"
    :mask-closable="maskClosable"
    :closable="closable"
    :footer-hide="hideFooter"
    :ok-text="okText"
    :cancel-text="cancelText"
    transfer
    @on-ok="handleOk"
    @on-cancel="handleCancel"
  >
    <slot>
      <span class="re-dialog__content text-sm leading-[22px] text-text-regular">{{ content }}</span>
    </slot>
    <template v-if="!hideFooter && slots.footer" #footer>
      <slot name="footer" />
    </template>
  </Modal>
</template>
