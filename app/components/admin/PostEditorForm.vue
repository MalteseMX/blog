<script setup lang="ts">
import type { CategorySummary, TagSummary } from '~~/shared/types/blog'

const props = defineProps<{
  postId?: string
}>()

const router = useRouter()
const { data: site } = await useSiteData()

const settingsOpen = ref(false)

const { data: tax } = await useAsyncData('admin-taxonomy-editor', () =>
  $fetch<{ categories: CategorySummary[]; tags: TagSummary[] }>('/api/admin/taxonomy')
)

const form = reactive({
  title: '',
  slug: '',
  summary: '',
  contentMd: '',
  coverUrl: '',
  license: '',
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
    form.license = p.license || ''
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
      license: form.license.trim() || null,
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
  <AdminWorkspace flush>
    <template #leading>
      <NuxtLink to="/admin/posts" class="admin-btn-icon flex-shrink-0" title="返回文章列表">
        <Icon name="ri:arrow-left-line" class="size-4" />
      </NuxtLink>
    </template>

    <template #title>
      <input
        v-model="form.title"
        type="text"
        placeholder="输入文章标题..."
        class="flex-1 min-w-0 h-9 text-base font-semibold tracking-tight bg-transparent outline-none text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-600"
      />
    </template>

    <template #actions>
      <span
        class="hidden md:inline-flex px-2 py-0.5 text-[11px] rounded-full border border-dashed flex-shrink-0"
        :class="
          form.status === 'published'
            ? 'border-emerald-400/70 text-emerald-600 dark:text-emerald-400'
            : 'border-amber-400/70 text-amber-600 dark:text-amber-400'
        "
      >
        {{ form.status === 'published' ? '已发布' : '草稿' }}
      </span>

      <span
        v-if="savedNotice"
        class="text-xs text-emerald-600 dark:text-emerald-400 hidden xl:inline"
      >
        {{ savedNotice }}
      </span>
      <span v-else-if="errorMsg" class="text-xs text-red-500 hidden xl:inline">
        {{ errorMsg }}
      </span>

      <NuxtLink
        v-if="postId && form.slug"
        :to="`/${form.slug}`"
        target="_blank"
        class="admin-btn-secondary"
      >
        <Icon name="ri:eye-line" class="size-3.5" />
        <span class="hidden sm:inline">预览</span>
      </NuxtLink>

      <button type="button" :disabled="saving" class="admin-btn-secondary" @click="save('draft')">
        <Icon name="ri:draft-line" class="size-3.5" />
        <span class="hidden sm:inline">存草稿</span>
      </button>

      <button type="button" :disabled="saving" class="admin-btn-primary" @click="save('published')">
        <Icon
          :name="saving ? 'ri:loader-4-line' : 'ri:send-plane-fill'"
          class="size-3.5"
          :class="saving ? 'animate-spin' : ''"
        />
        <span>{{ saving ? '保存中...' : '发布' }}</span>
      </button>

      <button
        type="button"
        class="admin-btn-icon"
        :class="
          settingsOpen
            ? '!border-neutral-600 bg-neutral-100 dark:bg-neutral-900 !text-neutral-950 dark:!text-white'
            : ''
        "
        :title="settingsOpen ? '收起文章属性' : '展开文章属性'"
        @click="settingsOpen = !settingsOpen"
      >
        <Icon
          :name="settingsOpen ? 'ri:side-bar-fill' : 'ri:side-bar-line'"
          class="size-4 rotate-180"
        />
      </button>
    </template>

    <div
      v-if="loadingPost"
      class="flex-1 flex items-center justify-center text-sm text-neutral-500"
    >
      加载中...
    </div>

    <div v-else class="relative flex-1 min-h-0 flex overflow-hidden">
      <div class="flex-1 min-w-0 min-h-0 flex flex-col">
        <AdminMarkdownEditor v-model="form.contentMd" fill-height borderless />
      </div>

      <div
        v-if="settingsOpen"
        class="fixed inset-0 z-30 bg-black/20 dark:bg-black/50 backdrop-blur-[2px] xl:hidden"
        @click="settingsOpen = false"
      />

      <aside
        v-if="settingsOpen"
        class="fixed xl:static top-14 xl:top-0 right-0 bottom-0 z-40 w-80 max-w-[85vw] xl:w-[320px] flex-shrink-0 h-[calc(100vh-3.5rem)] xl:h-full overflow-y-auto thin-scrollbar border-l border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-2xl xl:shadow-none"
      >
        <div class="p-5 space-y-5">
          <div class="flex items-center justify-between">
            <h2 class="text-xs font-semibold uppercase tracking-widest text-neutral-500">
              文章属性
            </h2>
            <button
              type="button"
              class="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              title="收起属性栏"
              aria-label="收起属性栏"
              @click="settingsOpen = false"
            >
              <Icon name="ri:close-line" class="size-4" />
            </button>
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              URL Slug
            </label>
            <input
              v-model="form.slug"
              type="text"
              placeholder="留空则按标题自动生成"
              class="admin-input-sm"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              封面图
            </label>
            <AdminImageUploader v-model="form.coverUrl" label="上传封面" aspect="square" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              摘要（留空自动提取）
            </label>
            <textarea
              v-model="form.summary"
              rows="3"
              placeholder="简短介绍文章内容..."
              class="admin-input-sm resize-none"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              分类
            </label>
            <select v-model="form.categoryId" class="admin-input-sm bg-white dark:bg-neutral-950">
              <option :value="null">未分类</option>
              <option v-for="cat in tax?.categories || []" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              标签（回车添加）
            </label>
            <div v-if="form.tagNames.length" class="flex flex-wrap gap-1.5 mb-2">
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
                class="admin-input-sm flex-1 min-w-0"
                @keydown.enter.prevent="addTag()"
              />
              <button type="button" class="admin-btn-secondary !h-auto py-1" @click="addTag()">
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
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              发布时间（选填）
            </label>
            <input v-model="form.publishedAt" type="datetime-local" class="admin-input-sm" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              许可协议
            </label>
            <AdminLicenseSelector
              v-model="form.license"
              mode="post"
              :default-license="site?.settings.defaultLicense"
              compact
            />
          </div>

          <label
            class="flex items-center justify-between pt-3 border-t border-dashed border-neutral-200 dark:border-neutral-800 text-xs cursor-pointer select-none"
          >
            <span class="font-medium text-neutral-700 dark:text-neutral-300">置顶该文章</span>
            <input
              v-model="form.isPinned"
              type="checkbox"
              class="accent-neutral-900 dark:accent-white size-4"
            />
          </label>
        </div>
      </aside>
    </div>
  </AdminWorkspace>
</template>
