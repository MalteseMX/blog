<script setup lang="ts">
import type { CategorySummary, TagSummary } from '~~/shared/types/blog'

const props = defineProps<{
  postId?: string
}>()

const router = useRouter()

const { data: tax } = await useAsyncData('admin-taxonomy-editor', () =>
  $fetch<{ categories: CategorySummary[]; tags: TagSummary[] }>('/api/admin/taxonomy')
)

const form = reactive({
  title: '',
  slug: '',
  summary: '',
  contentMd: '',
  coverUrl: '',
  categoryId: null as number | null,
  tagNames: [] as string[],
  status: 'draft' as 'draft' | 'published' | 'archived',
  isPinned: false,
  publishedAt: ''
})

const tagInput = ref('')
const saving = ref(false)
const errorMsg = ref('')
const savedNotice = ref('')
const loadingPost = ref(Boolean(props.postId))

if (props.postId) {
  try {
    const res = await $fetch<{ post: any }>(`/api/admin/posts/${props.postId}`)
    const p = res.post
    form.title = p.title || ''
    form.slug = p.slug || ''
    form.summary = p.summary || ''
    form.contentMd = p.contentMd || ''
    form.coverUrl = p.coverUrl || ''
    form.categoryId = p.categoryId ?? null
    form.tagNames = (p.tags || []).map((t: TagSummary) => t.name)
    form.status = p.status || 'draft'
    form.isPinned = Boolean(p.isPinned)
    form.publishedAt = p.publishedAt ? p.publishedAt.slice(0, 16) : ''
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '加载文章失败'
  } finally {
    loadingPost.value = false
  }
}

function addTag(name?: string) {
  const val = (name ?? tagInput.value).trim().replace(/^#/, '')
  if (!val) return
  if (!form.tagNames.includes(val)) {
    form.tagNames.push(val)
  }
  tagInput.value = ''
}

function removeTag(name: string) {
  form.tagNames = form.tagNames.filter((t) => t !== name)
}

async function save(targetStatus?: 'draft' | 'published') {
  if (targetStatus) form.status = targetStatus
  errorMsg.value = ''
  savedNotice.value = ''
  saving.value = true

  try {
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      summary: form.summary,
      contentMd: form.contentMd,
      coverUrl: form.coverUrl || null,
      categoryId: form.categoryId,
      tagNames: form.tagNames,
      status: form.status,
      isPinned: form.isPinned,
      publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null
    }

    if (props.postId) {
      await $fetch(`/api/admin/posts/${props.postId}`, { method: 'PUT', body: payload })
      savedNotice.value = form.status === 'published' ? '已保存并发布' : '草稿已保存'
    } else {
      const res = await $fetch<{ post: { id: string } }>('/api/admin/posts', {
        method: 'POST',
        body: payload
      })
      router.replace(`/admin/posts/${res.post.id}`)
      return
    }
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || '保存失败'
  } finally {
    saving.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    if (!saving.value && form.title.trim()) {
      void save()
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="flex flex-col flex-1 min-h-0 gap-4">
    <!-- 顶部操作栏（固定不随正文滚动） -->
    <div
      class="flex-shrink-0 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/admin/posts"
          class="inline-flex items-center justify-center size-9 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 transition-colors"
          title="返回文章列表"
        >
          <Icon name="ri:arrow-left-line" class="size-4" />
        </NuxtLink>
        <div>
          <h1 class="text-xl font-bold tracking-tight">
            {{ postId ? '编辑文章' : '写新文章' }}
          </h1>
          <p v-if="savedNotice" class="text-xs text-emerald-600 dark:text-emerald-400">
            {{ savedNotice }}
          </p>
          <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          v-if="postId && form.slug"
          :to="`/${form.slug}`"
          target="_blank"
          class="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 transition-colors"
        >
          <Icon name="ri:eye-line" class="size-3.5" />
          <span>预览</span>
        </NuxtLink>

        <button
          type="button"
          :disabled="saving"
          class="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-full border border-dashed border-neutral-400 dark:border-neutral-600 hover:border-neutral-900 dark:hover:border-white transition-colors cursor-pointer disabled:opacity-50"
          @click="save('draft')"
        >
          <Icon name="ri:draft-line" class="size-3.5" />
          <span>存草稿</span>
        </button>

        <button
          type="button"
          :disabled="saving"
          class="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900 cursor-pointer disabled:opacity-50"
          @click="save('published')"
        >
          <Icon
            :name="saving ? 'ri:loader-4-line' : 'ri:send-plane-fill'"
            class="size-3.5"
            :class="saving ? 'animate-spin' : ''"
          />
          <span>{{ saving ? '保存中...' : '发布文章' }}</span>
        </button>
      </div>
    </div>

    <div v-if="loadingPost" class="p-10 text-center text-sm text-neutral-500">加载中...</div>

    <div v-else class="flex-1 min-h-0 flex flex-col lg:flex-row gap-5 lg:overflow-hidden">
      <!-- 左侧：固定标题栏 + 独立上下滚动的可视化编辑器 -->
      <div class="flex-1 min-w-0 min-h-0 flex flex-col gap-3">
        <input
          v-model="form.title"
          type="text"
          placeholder="输入文章标题..."
          class="flex-shrink-0 w-full px-5 py-3 text-lg sm:text-xl font-bold rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 outline-none focus:border-neutral-600 dark:focus:border-neutral-400"
        />

        <AdminMarkdownEditor v-model="form.contentMd" fill-height />
      </div>

      <!-- 右侧：固定文章属性面板（内容过高时仅面板内部独立滚动，不随正文滚走） -->
      <aside
        class="w-full lg:w-80 xl:w-[340px] flex-shrink-0 lg:h-full lg:overflow-y-auto thin-scrollbar space-y-4 p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85"
      >
        <h2 class="text-xs font-semibold uppercase tracking-widest text-neutral-500">文章属性</h2>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >URL Slug</label
          >
          <input
            v-model="form.slug"
            type="text"
            placeholder="留空则按标题自动生成"
            class="w-full px-3 py-2 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >封面图（R2）</label
          >
          <AdminImageUploader v-model="form.coverUrl" label="上传封面" aspect="square" />
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >摘要（留空自动提取）</label
          >
          <textarea
            v-model="form.summary"
            rows="3"
            placeholder="简短介绍文章内容..."
            class="w-full px-3 py-2 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500 resize-none"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >分类</label
          >
          <select
            v-model="form.categoryId"
            class="w-full px-3 py-2 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 outline-none focus:border-neutral-500"
          >
            <option :value="null">未分类</option>
            <option v-for="cat in tax?.categories || []" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >标签（回车添加）</label
          >
          <div class="flex flex-wrap gap-1.5 mb-2">
            <span
              v-for="tag in form.tagNames"
              :key="tag"
              class="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border border-dashed border-neutral-400 dark:border-neutral-600"
            >
              <span>#{{ tag }}</span>
              <button
                type="button"
                class="hover:text-red-500 cursor-pointer"
                @click="removeTag(tag)"
              >
                <Icon name="ri:close-line" class="size-3" />
              </button>
            </span>
          </div>
          <div class="flex gap-2">
            <input
              v-model="tagInput"
              type="text"
              placeholder="输入标签名按回车"
              class="flex-1 px-3 py-1.5 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
              @keydown.enter.prevent="addTag()"
            />
            <button
              type="button"
              class="px-3 py-1.5 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 cursor-pointer"
              @click="addTag()"
            >
              添加
            </button>
          </div>
          <div v-if="tax?.tags?.length" class="flex flex-wrap gap-1 pt-1">
            <button
              v-for="t in tax.tags.slice(0, 10)"
              :key="t.id"
              type="button"
              class="px-2 py-0.5 text-[11px] rounded-full text-neutral-500 hover:text-neutral-900 dark:hover:text-white border border-transparent hover:border-dashed hover:border-neutral-400 cursor-pointer"
              @click="addTag(t.name)"
            >
              + #{{ t.name }}
            </button>
          </div>
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
            >发布时间（选填）</label
          >
          <input
            v-model="form.publishedAt"
            type="datetime-local"
            class="w-full px-3 py-2 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
          />
        </div>

        <label class="flex items-center justify-between pt-2 text-xs cursor-pointer select-none">
          <span class="font-medium text-neutral-700 dark:text-neutral-300">置顶该文章</span>
          <input
            v-model="form.isPinned"
            type="checkbox"
            class="accent-neutral-900 dark:accent-white size-4"
          />
        </label>
      </aside>
    </div>
  </div>
</template>
