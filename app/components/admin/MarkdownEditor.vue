<script setup lang="ts">
import 'vditor/dist/index.css'
import type Vditor from 'vditor'
import {
  clearEditingCodeHighlights,
  syncEditingCodeHighlights
} from '~/utils/vditor-code-highlight'

const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    fillHeight?: boolean
    borderless?: boolean
  }>(),
  {
    placeholder: '',
    fillHeight: false,
    borderless: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [val: string]
}>()

const colorMode = useColorMode()
const { openFromContainer } = usePhotoSwipe()
const { uploadError, uploadFile } = useUpload()

const hostEl = ref<HTMLElement | null>(null)
const ready = ref(false)

let vditor: Vditor | null = null
let unmounted = false
let internalUpdate = false
let highlightRaf: number | null = null
let observer: MutationObserver | null = null

const VDITOR_CDN = '/_vditor'
const CONTENT_THEME_PATH = '/_vditor/dist/css/content-theme'

function isDarkMode() {
  return colorMode.value === 'dark'
}

function scheduleCodeHighlight() {
  if (highlightRaf !== null) cancelAnimationFrame(highlightRaf)
  highlightRaf = requestAnimationFrame(() => {
    highlightRaf = null
    if (!unmounted) {
      syncEditingCodeHighlights(hostEl.value, isDarkMode())
    }
  })
}

function ensureHljsLoaded() {
  if (typeof window === 'undefined') return
  if ((window as unknown as { hljs?: unknown }).hljs) return
  if (document.getElementById('vditor-local-hljs')) return
  const script = document.createElement('script')
  script.id = 'vditor-local-hljs'
  script.src = `${VDITOR_CDN}/dist/js/highlight.js/highlight.min.js`
  script.onload = () => scheduleCodeHighlight()
  document.head.appendChild(script)
}

function applyTheme() {
  if (!vditor || !ready.value) return
  const dark = isDarkMode()
  vditor.setTheme(
    dark ? 'dark' : 'classic',
    dark ? 'dark' : 'light',
    dark ? 'github-dark' : 'github',
    CONTENT_THEME_PATH
  )
  scheduleCodeHighlight()
}

function handleEditorClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!(target instanceof HTMLImageElement)) {
    scheduleCodeHighlight()
    return
  }
  if (!target.src) return
  // 忽略 Vditor 表情图与加载占位图标
  if (target.closest('.vditor-hint') || target.src.includes('/images/emoji/')) return

  const container =
    target.closest<HTMLElement>('.vditor-ir, .vditor-wysiwyg, .vditor-preview') || hostEl.value
  if (!container) return

  event.preventDefault()
  event.stopPropagation()
  void openFromContainer(container, target)
}

onMounted(async () => {
  if (!hostEl.value) return
  ensureHljsLoaded()
  const { default: VditorCtor } = await import('vditor')
  if (unmounted || !hostEl.value) return

  const dark = isDarkMode()

  vditor = new VditorCtor(hostEl.value, {
    cdn: VDITOR_CDN,
    lang: 'zh_CN',
    icon: 'ant',
    mode: 'ir',
    value: props.modelValue || '',
    height: props.fillHeight ? '100%' : 560,
    minHeight: props.fillHeight ? 320 : 460,
    placeholder:
      props.placeholder ||
      'Typora 风格即时渲染：任意位置输入 **粗体**、*斜体*、## 标题、```ts 代码块、![说明](url) 图片即可实时生效，支持粘贴或拖拽图片直传 R2...',
    theme: dark ? 'dark' : 'classic',
    cache: {
      enable: false
    },
    toolbarConfig: {
      pin: false
    },
    counter: {
      enable: false
    },
    outline: {
      enable: false,
      position: 'right'
    },
    hint: {
      emojiPath: `${VDITOR_CDN}/dist/images/emoji`
    },
    preview: {
      actions: [],
      theme: {
        current: dark ? 'dark' : 'light',
        path: CONTENT_THEME_PATH
      },
      hljs: {
        enable: true,
        style: dark ? 'github-dark' : 'github',
        lineNumber: false,
        defaultLang: ''
      },
      markdown: {
        autoSpace: false,
        fixTermTypo: false,
        mark: true,
        codeBlockPreview: true,
        mathBlockPreview: false
      }
    },
    toolbar: [
      'headings',
      'bold',
      'italic',
      'strike',
      '|',
      'quote',
      'list',
      'ordered-list',
      'check',
      'line',
      '|',
      'code',
      'inline-code',
      'link',
      'table',
      'upload',
      '|',
      'undo',
      'redo',
      '|',
      'edit-mode',
      'outline',
      'fullscreen'
    ],
    upload: {
      accept: 'image/*',
      multiple: true,
      handler: async (files: File[]) => {
        const images = files.filter((f) => f.type.startsWith('image/'))
        if (!images.length) return '仅支持上传图片文件'
        vditor?.tip('正在上传图片至 R2...', 0)
        try {
          for (const file of images) {
            const uploaded = await uploadFile(file)
            if (!uploaded) {
              const msg = uploadError.value || '图片上传失败'
              vditor?.tip(msg, 3000)
              return msg
            }
            const alt = file.name.replace(/\.[^.]+$/, '')
            vditor?.insertValue(`![${alt}](${uploaded.url})\n`)
          }
          vditor?.tip('图片上传成功', 1500)
          return null
        } catch (err: any) {
          const msg = err?.message || '图片上传失败'
          vditor?.tip(msg, 3000)
          return msg
        }
      }
    },
    input(value: string) {
      internalUpdate = true
      emit('update:modelValue', value)
      scheduleCodeHighlight()
      nextTick(() => {
        internalUpdate = false
      })
    },
    after() {
      if (unmounted) {
        vditor?.destroy()
        vditor = null
        return
      }
      ready.value = true
      if (props.modelValue && vditor && vditor.getValue() !== props.modelValue) {
        vditor.setValue(props.modelValue, true)
      }

      // 监听代码块展开/收起与选区变化，在点击进入编辑态时实时高亮代码
      const irEl = hostEl.value?.querySelector('.vditor-ir')
      if (irEl) {
        observer = new MutationObserver(() => scheduleCodeHighlight())
        observer.observe(irEl, {
          attributes: true,
          attributeFilter: ['class'],
          childList: true,
          subtree: true,
          characterData: true
        })
      }
      document.addEventListener('selectionchange', scheduleCodeHighlight)
      scheduleCodeHighlight()
    }
  })
})

watch(
  () => props.modelValue,
  (val) => {
    if (internalUpdate || !vditor || !ready.value) return
    const next = val || ''
    if (vditor.getValue() !== next) {
      vditor.setValue(next, false)
      scheduleCodeHighlight()
    }
  }
)

watch(
  () => colorMode.value,
  () => {
    applyTheme()
  }
)

const charCount = computed(() => (props.modelValue || '').replace(/\s+/g, '').length)
const readingMinutes = computed(() => Math.max(1, Math.ceil(charCount.value / 400)))

onBeforeUnmount(() => {
  unmounted = true
  if (highlightRaf !== null) cancelAnimationFrame(highlightRaf)
  observer?.disconnect()
  observer = null
  document.removeEventListener('selectionchange', scheduleCodeHighlight)
  clearEditingCodeHighlights()
  if (vditor && ready.value) {
    vditor.destroy()
    vditor = null
  }
})
</script>

<template>
  <div
    class="vditor-blog-shell flex flex-col bg-white dark:bg-neutral-950 overflow-hidden"
    :class="
      borderless
        ? 'flex-1 min-h-0'
        : 'rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700'
    "
  >
    <!-- Vditor 主挂载容器（内部固定工具栏 + 独立滚动内容区） -->
    <div
      class="relative flex-1 min-h-0 flex flex-col"
      :class="fillHeight ? 'h-full' : ''"
      @click="handleEditorClick"
    >
      <div
        v-if="!ready"
        class="absolute inset-0 z-10 flex items-center justify-center gap-2 text-xs text-neutral-400 bg-white dark:bg-neutral-950"
      >
        <Icon name="ri:loader-4-line" class="size-4 animate-spin" />
        <span>正在初始化编辑器...</span>
      </div>

      <div ref="hostEl" class="flex-1 min-h-0 w-full" />
    </div>

    <!-- 底部极简状态条（固定不随正文滚动） -->
    <div
      class="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-1.5 text-xs border-t border-dashed border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 bg-neutral-50/50 dark:bg-neutral-900/30"
    >
      <div class="flex items-center gap-3">
        <span>{{ charCount }} 字</span>
        <span>预计阅读 {{ readingMinutes }} 分钟</span>
        <span v-if="uploadError" class="text-red-500">{{ uploadError }}</span>
      </div>
      <span class="hidden sm:inline">
        Ctrl+S 保存 · 支持粘贴 / 拖拽图片直传 R2 · 点击图片 PhotoSwipe 预览
      </span>
    </div>
  </div>
</template>
