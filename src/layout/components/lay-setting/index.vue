<script setup lang="ts">
/**
 * 系统设置抽屉：主题/亮暗/布局模式 + 界面显示开关。
 * 数据态写 theme / settings / multiTags store，持久化由 useSettings hook 统一回写。
 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { Switch } from 'view-ui-plus'
import { useThemeStore } from '@/store/modules/theme'
import { useSettingsStore } from '@/store/modules/settings'
import { useMultiTagsStore } from '@/store/modules/multiTags'
import { useDataThemeChange } from '@/layout/hooks/useDataThemeChange'
import { FONT_SIZE_OPTIONS, useSettings } from '@/layout/hooks/useSettings'
import { useSettingEvent } from '../lay-navbar/event'
import ReSegmented from '@/components/ReSegmented'
import LayoutModePicker from './LayoutModePicker.vue'

defineOptions({ name: 'LaySetting' })

const { settingOpen, closeSetting } = useSettingEvent()
const themeStore = useThemeStore()
const settingsStore = useSettingsStore()
const multiTagsStore = useMultiTagsStore()
const { layout } = storeToRefs(themeStore)
const {
  fixedHeader,
  hideTabs,
  showLogo,
  keepAlive,
  multiTagsCache,
  collapseShowText,
  fontSizeScale,
} = useSettings()
const { themeList, currentTheme, applyTheme, dataThemeChange, setLayout } = useDataThemeChange()
const dataTheme = computed(() => themeStore.darkMode)

/** 字号档位切换：ReSegmented 的值可能是字符串，统一转数字后写入 store */
function setFontSize(value: string | number): void {
  settingsStore.changeSetting('fontSizeScale', Number(value))
}

/** 界面显示开关清单（绑定 store 响应式引用，改动即时生效） */
const displayToggles = computed(() => [
  {
    key: 'fixedHeader',
    label: '固定页头',
    value: fixedHeader.value,
    on: (v: boolean) => settingsStore.changeSetting('fixedHeader', v),
  },
  {
    key: 'collapseShowText',
    label: '折叠菜单显示文字',
    value: collapseShowText.value,
    on: (v: boolean) => settingsStore.changeSetting('collapseShowText', v),
  },
  {
    key: 'hideTabs',
    label: '隐藏标签页',
    value: hideTabs.value,
    on: (v: boolean) => settingsStore.changeSetting('hideTabs', v),
  },
  {
    key: 'showLogo',
    label: '显示侧栏 Logo',
    value: showLogo.value,
    on: (v: boolean) => settingsStore.changeSetting('showLogo', v),
  },
  {
    key: 'keepAlive',
    label: '开启页面缓存',
    value: keepAlive.value,
    on: (v: boolean) => settingsStore.changeSetting('keepAlive', v),
  },
  {
    key: 'multiTagsCache',
    label: '标签页持久化',
    value: multiTagsCache.value,
    on: (v: boolean) => multiTagsStore.setMultiTagsCache(v),
  },
])
</script>

<template>
  <Teleport to="body">
    <Transition name="lay-setting">
      <div
        v-if="settingOpen"
        class="lay-setting-mask fixed inset-0 z-[3100] bg-bg-mask"
        role="dialog"
        aria-modal="true"
        aria-label="系统设置"
        @click.self="closeSetting"
      >
        <aside
          class="lay-setting-drawer absolute top-0 right-0 bottom-0 w-80 overflow-y-auto bg-bg-elevated p-4 shadow-lg"
        >
          <div
            class="lay-setting-head flex items-center justify-between border-b border-border-light pb-3 text-base font-semibold"
          >
            <span>系统设置</span>
            <button
              type="button"
              class="lay-setting-close cursor-pointer border-0 bg-transparent text-[13px] text-text-secondary"
              aria-label="关闭系统设置"
              title="关闭"
              @click="closeSetting"
            >
              关闭
            </button>
          </div>

          <section class="lay-setting-section mt-5">
            <h4 class="mb-2.5 text-[13px] text-text-secondary">布局模式</h4>
            <LayoutModePicker :model-value="layout" @update:model-value="setLayout" />
          </section>

          <section class="lay-setting-section mt-5">
            <h4 class="mb-2.5 text-[13px] text-text-secondary">主题风格</h4>
            <div class="lay-setting-options flex flex-wrap gap-2">
              <button
                v-for="theme in themeList"
                :key="theme.name"
                type="button"
                class="cursor-pointer rounded-md border px-3 py-1.5 text-[13px]"
                :class="
                  currentTheme === theme.name
                    ? 'active border-primary bg-primary-light text-primary'
                    : 'border-border-base bg-bg-container text-text-regular hover:border-primary hover:text-primary'
                "
                @click="applyTheme(theme.name)"
              >
                {{ theme.label }}
              </button>
            </div>
          </section>

          <section class="lay-setting-section mt-5">
            <h4 class="mb-2.5 text-[13px] text-text-secondary">亮暗模式</h4>
            <div class="lay-setting-options flex gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-md border px-3 py-1.5 text-[13px]"
                :class="
                  !dataTheme
                    ? 'active border-primary bg-primary-light text-primary'
                    : 'border-border-base bg-bg-container text-text-regular hover:border-primary hover:text-primary'
                "
                @click="dataThemeChange(false)"
              >
                亮色
              </button>
              <button
                type="button"
                class="cursor-pointer rounded-md border px-3 py-1.5 text-[13px]"
                :class="
                  dataTheme
                    ? 'active border-primary bg-primary-light text-primary'
                    : 'border-border-base bg-bg-container text-text-regular hover:border-primary hover:text-primary'
                "
                @click="dataThemeChange(true)"
              >
                暗色
              </button>
            </div>
          </section>

          <section class="lay-setting-section mt-5">
            <h4 class="mb-2.5 text-[13px] text-text-secondary">字体大小</h4>
            <ReSegmented
              class="lay-setting-font-size w-full"
              :model-value="fontSizeScale"
              :options="FONT_SIZE_OPTIONS"
              block
              @update:model-value="setFontSize"
            />
          </section>

          <section class="lay-setting-section mt-5">
            <h4 class="mb-2.5 text-[13px] text-text-secondary">界面显示</h4>
            <div class="lay-setting-switches flex flex-col">
              <div
                v-for="toggle in displayToggles"
                :key="toggle.key"
                class="lay-setting-row flex items-center justify-between py-2 text-[13px] text-text-regular"
              >
                <span>{{ toggle.label }}</span>
                <!-- rules/DESIGN.md §4.1 组件优先：开关用 view-ui-plus Switch，不自绘 -->
                <Switch
                  size="small"
                  :model-value="toggle.value"
                  @update:model-value="(v: unknown) => toggle.on(Boolean(v))"
                />
              </div>
            </div>
          </section>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 面板骨架、分区排版与选项按钮全部走模板上的 Tailwind 工具类。
   仅保留抽屉进出场过渡：Transition 的过渡类名由 Vue 生成，工具类无法表达。 */

/* 遮罩淡入淡出 + 抽屉右侧滑入滑出；两个元素必须同进同出，
   否则关闭时遮罩先消失、抽屉还在滑出会露出半截面板。 */
.lay-setting-enter-active,
.lay-setting-leave-active {
  transition: opacity 0.24s ease;
}
.lay-setting-enter-active .lay-setting-drawer,
.lay-setting-leave-active .lay-setting-drawer {
  transition: transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.lay-setting-enter-from,
.lay-setting-leave-to {
  opacity: 0;
}
.lay-setting-enter-from .lay-setting-drawer,
.lay-setting-leave-to .lay-setting-drawer {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .lay-setting-enter-active,
  .lay-setting-leave-active,
  .lay-setting-enter-active .lay-setting-drawer,
  .lay-setting-leave-active .lay-setting-drawer {
    transition: none;
  }
}
</style>
