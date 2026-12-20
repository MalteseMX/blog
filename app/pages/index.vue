<script setup lang="ts">
import type { PostListItem, ProjectItem } from '~~/shared/types/blog'

const { data: site } = await useSiteData()

const [{ data: postsRes }, { data: projectsRes }] = await Promise.all([
  useAsyncData('home-posts', () => $fetch<{ posts: PostListItem[] }>('/api/posts?limit=7')),
  useAsyncData('home-projects', () =>
    $fetch<{ projects: ProjectItem[] }>('/api/projects?featured=true')
  )
])

useHead(() => ({
  title: site.value?.settings.siteName || 'Maltese',
  meta: [{ name: 'description', content: site.value?.settings.heroSlogan || '' }]
}))
</script>

<template>
  <div>
    <!-- 未初始化提示横幅 -->
    <div v-if="site && !site.initialized" class="relative z-20 max-w-4xl mx-auto mt-6 px-7 xl:px-0">
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-dashed border-neutral-400 dark:border-neutral-600 bg-neutral-50/80 dark:bg-neutral-900/60 text-sm"
      >
        <div class="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
          <Icon name="ri:sparkling-2-line" class="size-4 flex-shrink-0" />
          <span>站点尚未完成初始化，请先创建管理员账号以启用博客与管理后台。</span>
        </div>
        <NuxtLink
          to="/setup"
          class="inline-flex items-center justify-center gap-1 px-4 py-1.5 text-xs font-semibold rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-85 transition-opacity flex-shrink-0"
        >
          <span>前往初始化</span>
          <Icon name="ri:arrow-right-line" class="size-3.5" />
        </NuxtLink>
      </div>
    </div>

    <!-- Hero 首屏 -->
    <section class="relative z-20 w-full max-w-4xl mx-auto mt-14 px-7 md:mt-24 xl:px-0">
      <div class="flex flex-col items-center md:flex-row">
        <div class="relative w-full md:w-1/2">
          <h1
            class="mb-5 text-4xl font-bold leading-tight md:text-4xl lg:text-6xl text-neutral-900 dark:text-white"
          >
            {{ site?.settings.heroTitle || 'Maltese' }}
          </h1>
          <p class="mb-5 text-base font-semibold text-neutral-800 dark:text-neutral-200">
            {{ site?.settings.heroSlogan }}
          </p>
          <p
            class="mb-2 text-sm sm:text-base leading-relaxed text-neutral-600 dark:text-neutral-400"
          >
            {{ site?.settings.heroBio }}
          </p>

          <!-- 社交图标（统一 Remix Icon） -->
          <div v-if="site?.settings.socials?.length" class="flex flex-wrap items-center gap-5 mt-6">
            <a
              v-for="social in site.settings.socials"
              :key="social.name + social.url"
              :href="social.url"
              :title="social.name"
              :aria-label="social.name"
              :target="social.url.startsWith('/') ? undefined : '_blank'"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Icon :name="social.icon" class="size-5" />
            </a>
          </div>
        </div>

        <div
          class="relative justify-end w-full mt-10 md:flex md:pl-10 md:w-1/2 md:mt-0 md:translate-y-4 xl:translate-y-0"
        >
          <div class="relative z-30 w-full max-w-72 md:max-w-80 mx-auto md:mx-0">
            <img
              v-if="site?.settings.heroAvatar"
              :src="site.settings.heroAvatar"
              :alt="site.settings.heroTitle"
              decoding="async"
              class="w-full h-full mx-auto rounded-3xl object-cover aspect-square border border-neutral-200/70 dark:border-neutral-800 shadow-sm"
            />
            <div
              v-else
              class="w-full aspect-square rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900/50 flex flex-col items-center justify-center gap-3 text-neutral-400 dark:text-neutral-600"
            >
              <Icon name="ri:user-smile-line" class="size-16" />
              <span class="text-xs tracking-wider">可在后台设置头像</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 分隔符：文章 -->
    <CommonSectionSeparator title="我写的文章" />

    <!-- 文章板块 -->
    <section class="max-w-4xl mx-auto px-7 lg:px-0">
      <h2
        class="text-2xl font-bold leading-10 tracking-tight text-neutral-900 dark:text-neutral-100"
      >
        文章
      </h2>

      <!-- 分类内联统计 -->
      <p
        v-if="site?.categories?.length"
        class="mb-2 mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed"
      >
        分类：
        <template v-for="(cat, idx) in site.categories" :key="cat.id">
          <NuxtLink
            :to="`/category/${cat.slug}`"
            class="hover:underline decoration-dashed underline-offset-4 hover:text-neutral-900 dark:hover:text-white"
          >
            {{ cat.name }} ({{ cat.postCount || 0 }})
          </NuxtLink>
          <span v-if="idx < site.categories.length - 1">、</span>
        </template>
      </p>

      <!-- 标签内联统计 -->
      <p
        v-if="site?.tags?.length"
        class="mb-6 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed"
      >
        标签：
        <template v-for="(tag, idx) in site.tags.slice(0, 12)" :key="tag.id">
          <NuxtLink
            :to="`/tag/${tag.slug}`"
            class="hover:underline decoration-dashed underline-offset-4 hover:text-neutral-900 dark:hover:text-white"
          >
            #{{ tag.name }} ({{ tag.postCount || 0 }})
          </NuxtLink>
          <span v-if="idx < Math.min(site.tags.length, 12) - 1">、</span>
        </template>
      </p>

      <!-- 文章列表 -->
      <div class="w-full max-w-4xl mx-auto my-7 space-y-6">
        <BlogPostCard v-for="post in postsRes?.posts || []" :key="post.id" :post="post" />

        <div
          v-if="!postsRes?.posts?.length"
          class="p-10 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-sm text-neutral-500 dark:text-neutral-400"
        >
          还没有发布任何文章，去后台写下第一篇吧。
        </div>
      </div>

      <div class="flex items-center justify-center w-full py-5">
        <NuxtLink
          to="/posts"
          class="inline-flex items-center gap-1.5 w-auto px-5 py-2.5 mt-3 text-sm font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 hover:border-neutral-700 border-neutral-900 dark:hover:border-neutral-300 hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900"
        >
          <span>查看所有文章</span>
        </NuxtLink>
      </div>
    </section>

    <!-- 项目板块 -->
    <template v-if="projectsRes?.projects?.length">
      <CommonSectionSeparator title="我做的项目" />

      <section class="max-w-4xl mx-auto px-7 lg:px-0">
        <h2
          class="text-2xl font-bold leading-10 tracking-tight text-neutral-900 dark:text-neutral-100"
        >
          项目
        </h2>

        <div class="grid items-stretch w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-7 mt-7">
          <BlogProjectCard
            v-for="project in projectsRes.projects"
            :key="project.id"
            :project="project"
          />
        </div>

        <div class="flex items-center justify-center w-full py-5">
          <NuxtLink
            to="/projects"
            class="inline-flex items-center gap-1.5 w-auto px-5 py-2.5 mt-5 text-sm font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 hover:border-neutral-700 border-neutral-900 dark:hover:border-neutral-300 hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900"
          >
            <span>查看所有项目</span>
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>
