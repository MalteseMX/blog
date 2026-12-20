<script setup lang="ts">
import type { PostListItem } from '~~/shared/types/blog'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const { data: site } = await useSiteData()

const { data } = await useAsyncData(
  () => `category-${slug.value}`,
  () =>
    $fetch<{
      posts: PostListItem[]
      category: { name: string; description: string | null } | null
    }>('/api/posts', {
      query: { category: slug.value }
    })
)

useHead(() => ({
  title: `${data.value?.category?.name || slug.value} · ${site.value?.settings.siteName || 'Maltese'}`
}))
</script>

<template>
  <section class="relative z-20 max-w-2xl mx-auto my-12 px-7 lg:px-0">
    <div class="w-full mx-auto">
      <h1
        class="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl lg:text-4xl"
      >
        {{ data?.category?.name || slug }}
      </h1>
      <p class="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400 sm:mt-4 sm:text-base">
        {{
          data?.category?.description || `归档在「${data?.category?.name || slug}」分类下的文章。`
        }}
      </p>
    </div>

    <div class="flex flex-col items-stretch w-full gap-5 my-8">
      <BlogPostCard v-for="post in data?.posts || []" :key="post.id" :post="post" />
      <div
        v-if="!data?.posts?.length"
        class="p-10 text-center text-sm rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
      >
        该分类下暂无文章。
      </div>
    </div>
  </section>
</template>
