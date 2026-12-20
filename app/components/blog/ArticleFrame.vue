<script setup lang="ts">
import type { TocItem } from '~~/shared/types/blog'

defineProps<{
  title: string
  toc?: TocItem[]
}>()
</script>

<template>
  <div
    class="relative z-30 max-w-4xl pb-1 mx-auto mt-10 bg-white dark:bg-neutral-950 md:rounded-t-md text-neutral-900 dark:text-neutral-100"
  >
    <!-- 顶部圆角 + 左右 1px 竖向渐隐边框 -->
    <div
      class="relative flex flex-col px-7 pt-8 border-t border-b-0 md:border-r md:border-l md:pt-16 lg:px-0 justify-stretch md:rounded-t-2xl border-neutral-200 dark:border-neutral-800"
    >
      <div
        class="absolute top-0 left-0 hidden w-px h-full mt-1 -translate-x-px md:block bg-gradient-to-b from-transparent to-white dark:to-neutral-950"
      />
      <div
        class="absolute top-0 right-0 hidden w-px h-full mt-1 translate-x-px md:block bg-gradient-to-b from-transparent to-white dark:to-neutral-950"
      />

      <h1
        class="w-full max-w-2xl mx-auto text-3xl font-bold leading-tight text-left mb-4 md:mb-6 md:text-4xl dark:text-neutral-100 lg:text-5xl"
      >
        {{ title }}
      </h1>

      <div
        v-if="$slots.meta"
        class="w-full max-w-2xl mx-auto mb-6 font-medium text-sm text-neutral-500 dark:text-neutral-400"
      >
        <slot name="meta" />
      </div>

      <!-- 窄屏（< xl）使用文首折叠目录；宽屏（xl+）改用视口最右侧悬浮目录，避免重复 -->
      <div v-if="toc?.length" class="xl:hidden">
        <BlogArticleToc :toc="toc" mode="inline" />
      </div>
    </div>

    <section class="relative w-full max-w-2xl mx-auto min-w-0">
      <article
        data-post-body
        class="w-full max-w-2xl min-w-0 mx-auto prose prose-sm px-7 lg:px-0 lg:prose-lg dark:prose-invert prose-h3:font-bold prose-h4:font-bold prose-code:font-medium prose-a:underline prose-a:decoration-dashed prose-a:decoration-neutral-300 dark:prose-a:decoration-neutral-600 prose-a:underline-offset-4 prose-a:text-inherit prose-a:font-normal"
      >
        <slot />
      </article>

      <div v-if="$slots.after" class="w-full max-w-2xl mx-auto px-7 lg:px-0">
        <slot name="after" />
      </div>
    </section>

    <!-- 宽屏右侧悬浮目录：固定置于视口最右侧边缘，不侵入文章显示区 -->
    <BlogArticleToc v-if="toc?.length" :toc="toc" mode="floating" />
  </div>
</template>
