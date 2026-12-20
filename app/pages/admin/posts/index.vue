<script setup lang="ts">
import type { PostListItem } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const statusFilter = ref<'all' | 'published' | 'draft'>('all')
const keyword = ref('')

const { data, refresh } = await useAsyncData(
  'admin-posts',
  () =>
    $fetch<{ posts: PostListItem[] }>('/api/admin/posts', {
      query: {
        ...(statusFilter.value !== 'all' ? { status: statusFilter.value } : {}),
        ...(keyword.value.trim() ? { q: keyword.value.trim() } : {})
      }
    }),
  { watch: [statusFilter] }
)

async function removePost(post: PostListItem) {
  if (!window.confirm(`确定要彻底删除《${post.title}》吗？`)) return
  await $fetch(`/api/admin/posts/${post.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">文章管理</h1>
        <p class="mt-1 text-sm text-neutral-500">管理所有已发布文章与草稿</p>
      </div>
      <NuxtLink
        to="/admin/posts/new"
        class="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900"
      >
        <Icon name="ri:quill-pen-line" class="size-4" />
        <span>写新文章</span>
      </NuxtLink>
    </div>

    <!-- 筛选与搜索 -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex items-center gap-1.5">
        <button
          v-for="tab in [
            { value: 'all', label: '全部' },
            { value: 'published', label: '已发布' },
            { value: 'draft', label: '草稿' }
          ] as const"
          :key="tab.value"
          type="button"
          class="px-3.5 py-1.5 text-xs rounded-full border border-dashed transition-colors cursor-pointer"
          :class="
            statusFilter === tab.value
              ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900 font-medium'
              : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:border-neutral-500'
          "
          @click="statusFilter = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <form class="relative w-full sm:w-64" @submit.prevent="refresh()">
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索标题或 Slug..."
          class="w-full px-3.5 py-2 pr-8 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/80 dark:bg-neutral-950/80 outline-none focus:border-neutral-500"
        />
        <Icon
          name="ri:search-line"
          class="size-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
        />
      </form>
    </div>

    <!-- 文章列表 -->
    <div class="space-y-3">
      <div
        v-for="post in data?.posts || []"
        :key="post.id"
        class="p-4 sm:p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <NuxtLink
              :to="`/admin/posts/${post.id}`"
              class="font-semibold text-base text-neutral-900 dark:text-neutral-100 hover:underline decoration-dashed underline-offset-4 truncate"
            >
              {{ post.title }}
            </NuxtLink>
            <span
              class="px-2 py-0.5 text-[11px] rounded-full border border-dashed"
              :class="
                post.status === 'published'
                  ? 'border-emerald-400/70 text-emerald-600 dark:text-emerald-400'
                  : 'border-amber-400/70 text-amber-600 dark:text-amber-400'
              "
            >
              {{ post.status === 'published' ? '已发布' : '草稿' }}
            </span>
            <span
              v-if="post.isPinned"
              class="text-xs text-neutral-500 inline-flex items-center gap-0.5"
            >
              <Icon name="ri:pushpin-2-line" class="size-3.5" />置顶
            </span>
          </div>
          <div class="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
            <span>/{{ post.slug }}</span>
            <span>·</span>
            <span>{{ formatChineseDate(post.publishedAt || post.updatedAt) }}</span>
            <template v-if="post.category">
              <span>·</span>
              <span>{{ post.category.name }}</span>
            </template>
            <span>·</span>
            <span>{{ post.viewsCount }} 阅读</span>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-shrink-0">
          <NuxtLink
            :to="`/${post.slug}`"
            target="_blank"
            class="p-2 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-500"
            title="查看页面"
          >
            <Icon name="ri:external-link-line" class="size-4" />
          </NuxtLink>
          <NuxtLink
            :to="`/admin/posts/${post.id}`"
            class="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-600 dark:hover:border-neutral-400"
          >
            <Icon name="ri:edit-line" class="size-3.5" />
            <span>编辑</span>
          </NuxtLink>
          <button
            type="button"
            class="p-2 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500 hover:border-red-400 hover:text-red-500 cursor-pointer"
            title="删除文章"
            @click="removePost(post)"
          >
            <Icon name="ri:delete-bin-6-line" class="size-4" />
          </button>
        </div>
      </div>

      <div
        v-if="!data?.posts?.length"
        class="p-12 text-center text-sm rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
      >
        暂无符合条件的文章。
      </div>
    </div>
  </div>
</template>
