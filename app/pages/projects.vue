<script setup lang="ts">
import type { ProjectItem } from '~~/shared/types/blog'

const { data: site } = await useSiteData()
const { data } = await useAsyncData('all-projects', () =>
  $fetch<{ projects: ProjectItem[] }>('/api/projects')
)

useHead(() => ({
  title: `项目 · ${site.value?.settings.siteName || 'Maltese'}`
}))
</script>

<template>
  <section class="relative z-20 max-w-4xl mx-auto my-12 px-7 lg:px-0">
    <div class="w-full mx-auto">
      <h1
        class="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl lg:text-4xl"
      >
        项目
      </h1>
    </div>

    <div
      v-if="data?.projects?.length"
      class="grid items-stretch w-full grid-cols-1 my-8 gap-7 sm:gap-5 sm:grid-cols-2"
    >
      <BlogProjectCard v-for="project in data.projects" :key="project.id" :project="project" />
    </div>

    <div
      v-else
      class="my-8 p-10 text-center text-sm rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
    >
      暂未添加项目展示，可在后台「项目管理」中添加。
    </div>
  </section>
</template>
