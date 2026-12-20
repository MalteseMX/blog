<script setup lang="ts">
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import { Markdown } from 'tiptap-markdown'

const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    fillHeight?: boolean
  }>(),
  {
    placeholder: '',
    fillHeight: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [val: string]
}>()

const mode = ref<'visual' | 'source'>('visual')
const fullscreen = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const { uploading, uploadError, uploadFile } = useUpload()

const editor = shallowRef<Editor | null>(null)
let internalUpdate = false

function getMarkdownFromEditor(ed: Editor): string {
  return (ed.storage as any)?.markdown?.getMarkdown?.() ?? ed.getText()
}

onMounted(() => {
  editor.value = new Editor({
    content: props.modelValue || '',
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] }
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-[14px]'
        }
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'underline decoration-dashed underline-offset-4'
        }
      }),
      Placeholder.configure({
        placeholder: props.placeholder || '开始写作... 支持 Markdown 快捷键、粘贴或拖拽图片直传 R2'
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown.configure({
        html: true,
        tightLists: true,
        transformPastedText: true,
        transformCopiedText: true
      })
    ],
    editorProps: {
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files || []).filter((f) =>
          f.type.startsWith('image/')
        )
        if (files.length) {
          event.preventDefault()
          void handleImageFiles(files)
          return true
        }
        return false
      },
      handleDrop(_view, event) {
        const files = Array.from(event.dataTransfer?.files || []).filter((f) =>
          f.type.startsWith('image/')
        )
        if (files.length) {
          event.preventDefault()
          void handleImageFiles(files)
          return true
        }
        return false
      }
    },
    onUpdate({ editor: ed }) {
      internalUpdate = true
      emit('update:modelValue', getMarkdownFromEditor(ed))
      nextTick(() => {
        internalUpdate = false
      })
    }
  })
})

watch(
  () => props.modelValue,
  (val) => {
    if (internalUpdate || !editor.value || mode.value === 'source') return
    const current = getMarkdownFromEditor(editor.value)
    if (val !== current) {
      editor.value.commands.setContent(val || '', false)
    }
  }
)

function toggleMode() {
  if (mode.value === 'visual') {
    mode.value = 'source'
  } else {
    mode.value = 'visual'
    nextTick(() => {
      editor.value?.commands.setContent(props.modelValue || '', false)
    })
  }
}

async function handleImageFiles(files: File[]) {
  for (const file of files) {
    const uploaded = await uploadFile(file)
    if (!uploaded) continue
    if (mode.value === 'visual' && editor.value) {
      editor.value.chain().focus().setImage({ src: uploaded.url, alt: uploaded.filename }).run()
    } else {
      const snippet = `\n![${uploaded.filename}](${uploaded.url})\n`
      emit('update:modelValue', `${props.modelValue}${snippet}`)
    }
  }
}

async function onFilePicked(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  if (files.length) {
    await handleImageFiles(files)
  }
  input.value = ''
}

function insertLink() {
  if (!editor.value) return
  const previous = editor.value.getAttributes('link').href || ''
  const url = window.prompt('输入链接地址 (https://...)', previous)
  if (url === null) return
  if (url.trim() === '') {
    editor.value.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  editor.value.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
}

const charCount = computed(() => (props.modelValue || '').replace(/\s+/g, '').length)
const readingMinutes = computed(() => Math.max(1, Math.ceil(charCount.value / 400)))

onBeforeUnmount(() => {
  editor.value?.destroy()
})
</script>

<template>
  <div
    class="flex flex-col rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 overflow-hidden"
    :class="
      fullscreen
        ? 'fixed inset-4 z-50 shadow-2xl'
        : fillHeight
          ? 'flex-1 min-h-[460px] lg:min-h-0'
          : ''
    "
  >
    <!-- Remix Icon 工具栏（固定不随正文滚动） -->
    <div
      class="flex-shrink-0 flex flex-wrap items-center justify-between gap-1 px-3 py-2 border-b border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60"
    >
      <div class="flex flex-wrap items-center gap-0.5">
        <template v-if="mode === 'visual' && editor">
          <button
            type="button"
            title="二级标题 (H2)"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('heading', { level: 2 })
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
          >
            <Icon name="ri:h-2" class="size-4" />
          </button>
          <button
            type="button"
            title="三级标题 (H3)"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('heading', { level: 3 })
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
          >
            <Icon name="ri:h-3" class="size-4" />
          </button>
          <button
            type="button"
            title="四级标题 (H4)"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('heading', { level: 4 })
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleHeading({ level: 4 }).run()"
          >
            <Icon name="ri:h-4" class="size-4" />
          </button>

          <span class="w-px h-4 mx-1 bg-neutral-300 dark:bg-neutral-700" />

          <button
            type="button"
            title="加粗"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('bold')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleBold().run()"
          >
            <Icon name="ri:bold" class="size-4" />
          </button>
          <button
            type="button"
            title="斜体"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('italic')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleItalic().run()"
          >
            <Icon name="ri:italic" class="size-4" />
          </button>
          <button
            type="button"
            title="删除线"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('strike')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleStrike().run()"
          >
            <Icon name="ri:strikethrough" class="size-4" />
          </button>
          <button
            type="button"
            title="行内代码"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('code')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleCode().run()"
          >
            <Icon name="ri:code-s-slash-line" class="size-4" />
          </button>

          <span class="w-px h-4 mx-1 bg-neutral-300 dark:bg-neutral-700" />

          <button
            type="button"
            title="无序列表"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('bulletList')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleBulletList().run()"
          >
            <Icon name="ri:list-unordered" class="size-4" />
          </button>
          <button
            type="button"
            title="有序列表"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('orderedList')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleOrderedList().run()"
          >
            <Icon name="ri:list-ordered" class="size-4" />
          </button>
          <button
            type="button"
            title="引用"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('blockquote')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleBlockquote().run()"
          >
            <Icon name="ri:double-quotes-l" class="size-4" />
          </button>
          <button
            type="button"
            title="代码块"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('codeBlock')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="editor.chain().focus().toggleCodeBlock().run()"
          >
            <Icon name="ri:code-box-line" class="size-4" />
          </button>
          <button
            type="button"
            title="插入表格"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            @click="
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            "
          >
            <Icon name="ri:table-2" class="size-4" />
          </button>
          <button
            type="button"
            title="分割线"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            @click="editor.chain().focus().setHorizontalRule().run()"
          >
            <Icon name="ri:separator" class="size-4" />
          </button>
          <button
            type="button"
            title="插入链接"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
            :class="
              editor.isActive('link')
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'text-neutral-600 dark:text-neutral-300'
            "
            @click="insertLink"
          >
            <Icon name="ri:link" class="size-4" />
          </button>
        </template>

        <!-- 上传图片至 R2 -->
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          multiple
          class="hidden"
          @change="onFilePicked"
        />
        <button
          type="button"
          title="上传图片至 R2"
          :disabled="uploading"
          class="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
          @click="fileInput?.click()"
        >
          <Icon
            :name="uploading ? 'ri:loader-4-line' : 'ri:image-add-line'"
            class="size-4"
            :class="uploading ? 'animate-spin' : ''"
          />
          <span class="hidden sm:inline">{{ uploading ? '上传中' : '插图' }}</span>
        </button>

        <template v-if="mode === 'visual' && editor">
          <span class="w-px h-4 mx-1 bg-neutral-300 dark:bg-neutral-700" />
          <button
            type="button"
            title="撤销"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            @click="editor.chain().focus().undo().run()"
          >
            <Icon name="ri:arrow-go-back-line" class="size-4" />
          </button>
          <button
            type="button"
            title="重做"
            class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            @click="editor.chain().focus().redo().run()"
          >
            <Icon name="ri:arrow-go-forward-line" class="size-4" />
          </button>
        </template>
      </div>

      <!-- 右侧：切换源码 / 全屏 -->
      <div class="flex items-center gap-1">
        <button
          type="button"
          class="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-dashed transition-colors cursor-pointer"
          :class="
            mode === 'source'
              ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900'
              : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-500'
          "
          @click="toggleMode"
        >
          <Icon name="ri:markdown-line" class="size-4" />
          <span>{{ mode === 'source' ? '返回可视化' : 'Markdown 源码' }}</span>
        </button>

        <button
          type="button"
          :title="fullscreen ? '退出全屏' : '专注全屏'"
          class="p-1.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
          @click="fullscreen = !fullscreen"
        >
          <Icon
            :name="fullscreen ? 'ri:fullscreen-exit-line' : 'ri:fullscreen-line'"
            class="size-4"
          />
        </button>
      </div>
    </div>

    <!-- 编辑正文区（唯一独立上下滚动区域） -->
    <div
      class="flex-1 min-h-0 overflow-y-auto thin-scrollbar p-5 sm:p-7"
      :class="!fillHeight && !fullscreen ? 'min-h-[380px] max-h-[620px]' : ''"
    >
      <ClientOnly>
        <div
          v-show="mode === 'visual'"
          class="tiptap-editor h-full prose prose-sm sm:prose-base max-w-none dark:prose-invert prose-h3:font-bold prose-h4:font-bold prose-a:underline prose-a:decoration-dashed prose-a:underline-offset-4"
        >
          <EditorContent v-if="editor" :editor="editor" class="h-full" />
        </div>

        <textarea
          v-show="mode === 'source'"
          :value="modelValue"
          placeholder="直接编辑 Markdown 源码..."
          class="w-full font-mono text-sm leading-7 bg-transparent outline-none text-neutral-800 dark:text-neutral-200"
          :class="
            fillHeight || fullscreen ? 'h-full min-h-[360px] resize-none' : 'min-h-[360px] resize-y'
          "
          @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        />
      </ClientOnly>
    </div>

    <!-- 底部状态条（固定不随正文滚动） -->
    <div
      class="flex-shrink-0 flex items-center justify-between px-4 py-2 text-xs border-t border-dashed border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400"
    >
      <div class="flex items-center gap-3">
        <span>{{ charCount }} 字</span>
        <span>预计阅读 {{ readingMinutes }} 分钟</span>
        <span v-if="uploadError" class="text-red-500">{{ uploadError }}</span>
      </div>
      <span>支持粘贴 / 拖拽图片直传 R2</span>
    </div>
  </div>
</template>
