<script setup lang="ts">
import type { PostDetail } from '~~/shared/types/blog'
import { resolvePostLicense } from '~~/shared/utils/license'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const { data: site } = await useSiteData()

const { data: post, error } = await useAsyncData(
  () => `post-${slug.value}`,
  () => $fetch<PostDetail>(`/api/posts/${encodeURIComponent(slug.value)}`)
)

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode || 404,
    statusMessage: '文章不存在或已下线'
  })
}

const resolvedLicense = computed(() =>
  post.value ? resolvePostLicense(post.value.license, site.value?.settings.defaultLicense) : null
)

useHead(() => ({
  title: post.value
    ? `${post.value.title} · ${site.value?.settings.siteName || 'Maltese'}`
    : site.value?.settings.siteName || 'Maltese',
  meta: [{ name: 'description', content: post.value?.summary || '' }]
}))
</script>

<template>
  <div v-if="post">
    <BlogArticleFrame :title="post.title" :toc="post.toc">
      <template #meta>
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{{ formatChineseDate(post.publishedAt || post.createdAt) }}</span>
          <template v-if="post.category">
            <span>·</span>
            <NuxtLink
              :to="`/category/${post.category.slug}`"
              class="hover:underline decoration-dashed underline-offset-4 hover:text-neutral-900 dark:hover:text-white"
            >
              {{ post.category.name }}
            </NuxtLink>
          </template>
          <template v-if="post.tags.length">
            <span>·</span>
            <span class="inline-flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="tag in post.tags"
                :key="tag.id"
                :to="`/tag/${tag.slug}`"
                class="hover:underline decoration-dashed underline-offset-4 hover:text-neutral-900 dark:hover:text-white"
              >
                #{{ tag.name }}
              </NuxtLink>
            </span>
          </template>
          <span>·</span>
          <span class="inline-flex items-center gap-1">
            <Icon name="ri:eye-line" class="size-3.5" />
            <span>{{ post.viewsCount }}</span>
          </span>
          <span
            v-if="post.status !== 'published'"
            class="px-2 py-0.5 text-xs rounded-full border border-dashed border-amber-400 text-amber-600 dark:text-amber-400"
          >
            草稿预览
          </span>
        </div>
      </template>

      <div v-html="post.contentHtml" />

      <template #after>
        <BlogArticleLicense
          v-if="resolvedLicense"
          :license="resolvedLicense"
          :author="site?.settings.siteName || 'Maltese'"
          :slug="post.slug"
          :published-at="post.publishedAt || post.createdAt"
        />
        <BlogCommentSection :slug="post.slug" />
      </template>
    </BlogArticleFrame>
  </div>
</template>
