<script setup lang="ts">
import type { PostListItem } from '~~/shared/types/blog'

const route = useRoute()
const router = useRouter()
const { data: site } = await useSiteData()

const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const debouncedQuery = ref(query.value)

let timer: ReturnType<typeof setTimeout> | null = null
watch(query, (val) => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    debouncedQuery.value = val.trim()
    router.replace({ query: debouncedQuery.value ? { q: debouncedQuery.value } : {} })
  }, 240)
})

const { data, pending } = await useAsyncData(
  'posts-list',
  () =>
    $fetch<{ posts: PostListItem[]; total: number }>('/api/posts', {
      query: debouncedQuery.value ? { q: debouncedQuery.value } : {}
    }),
  { watch: [debouncedQuery] }
)

useHead(() => ({
  title: `文章 · ${site.value?.settings.siteName || 'Maltese'}`
}))
</script>

<template>
  <section class="relative z-20 max-w-4xl mx-auto my-12 px-7 lg:px-0">
    <div class="relative z-20 w-full mx-auto lg:mx-0">
      <h1
        class="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl lg:text-4xl"
      >
        文章
      </h1>
    </div>

    <div class="flex flex-col w-full gap-4 my-8">
      <!-- 虚线搜索框 -->
      <label class="sr-only" for="searchInput">搜索关键词</label>
      <div class="relative">
        <input
          id="searchInput"
          v-model="query"
          type="search"
          placeholder="从文章标题、摘要和正文中查找关键词"
          autocomplete="off"
          class="w-full px-4 py-3 pr-10 text-sm border border-dashed rounded-xl outline-none bg-white/70 dark:bg-neutral-900/70 border-neutral-300 dark:border-neutral-700 focus:border-neutral-500 dark:focus:border-neutral-400 transition-colors"
        />
        <div
          class="absolute inset-y-0 right-3.5 flex items-center text-neutral-400 dark:text-neutral-500"
        >
          <button
            v-if="query"
            type="button"
            class="cursor-pointer hover:text-neutral-700 dark:hover:text-neutral-200"
            aria-label="清空搜索"
            @click="query = ''"
          >
            <Icon name="ri:close-circle-line" class="size-4" />
          </button>
          <Icon v-else name="ri:search-line" class="size-4 pointer-events-none" />
        </div>
      </div>

      <div class="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
        <span>{{ data?.total ?? 0 }} 篇文章</span>
        <span v-if="pending" class="inline-flex items-center gap-1">
          <Icon name="ri:loader-4-line" class="size-3.5 animate-spin" />
          <span>检索中...</span>
        </span>
      </div>

      <div
        v-if="!pending && !data?.posts?.length"
        class="p-10 text-center text-sm rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400"
      >
        {{ debouncedQuery ? '没有匹配的文章，换个关键词试试。' : '还没有发布任何文章。' }}
      </div>

      <div v-else class="flex flex-col items-stretch w-full gap-5">
        <BlogPostCard v-for="post in data?.posts || []" :key="post.id" :post="post" />
      </div>
    </div>
  </section>
</template>
