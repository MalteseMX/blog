<script setup lang="ts">
import type { TocItem } from '~~/shared/types/blog'

defineProps<{
  title: string
  toc?: TocItem[]
}>()

const articleRef = ref<HTMLElement | null>(null)
const { openFromContainer } = usePhotoSwipe()

async function handleArticleClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null

  // 1. 代码块复制按钮
  const btn = target?.closest<HTMLButtonElement>('[data-copy-code]')
  if (btn) {
    const wrapper = btn.closest('[data-code-block]')
    const codeEl = wrapper?.querySelector('pre code')
    const text = codeEl?.textContent || ''
    if (!text) return

    try {
      await navigator.clipboard.writeText(text)
      const original = btn.textContent
      btn.textContent = '已复制'
      btn.dataset.copied = 'true'
      setTimeout(() => {
        btn.textContent = original || '复制'
        delete btn.dataset.copied
      }, 1500)
    } catch {
      // 忽略剪贴板权限拒绝
    }
    return
  }

  // 2. 正文图片 -> PhotoSwipe 真实缩放灯箱预览（支持图集切换、滚轮/手势缩放）
  if (target instanceof HTMLImageElement && target.src && articleRef.value) {
    event.preventDefault()
    await openFromContainer(articleRef.value, target)
  }
}
</script>

<template>
  <!-- 宽屏采用对称三列网格：中列文章严格居中，右列紧贴文章外侧展示粘性章节目录 -->
  <div
    class="relative z-30 w-full mt-10 xl:grid xl:grid-cols-[1fr_minmax(0,56rem)_1fr] xl:items-start"
  >
    <div class="hidden xl:block" aria-hidden="true" />

    <div class="w-full max-w-4xl mx-auto md:px-4 xl:px-0">
      <div
        class="relative pb-1 bg-white dark:bg-neutral-950 md:rounded-t-2xl text-neutral-900 dark:text-neutral-100"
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

          <!-- 窄屏（< xl）使用文首折叠目录；宽屏（xl+）使用文章右侧粘性目录 -->
          <div v-if="toc?.length" class="xl:hidden">
            <BlogArticleToc :toc="toc" mode="inline" />
          </div>
        </div>

        <section class="relative w-full max-w-2xl mx-auto min-w-0">
          <article
            ref="articleRef"
            data-post-body
            class="blog-prose w-full max-w-2xl min-w-0 mx-auto px-7 lg:px-0"
            @click="handleArticleClick"
          >
            <slot />
          </article>

          <div v-if="$slots.after" class="w-full max-w-2xl mx-auto px-7 lg:px-0">
            <slot name="after" />
          </div>
        </section>
      </div>
    </div>

    <!-- 宽屏右侧栏：紧贴文章卡片右边框外侧，滚动平滑吸顶，不飘到屏幕最右边缘也不遮挡正文 -->
    <div class="hidden xl:block sticky top-24 self-start pl-5 pr-3 2xl:pl-8 pt-10 min-w-0">
      <BlogArticleToc v-if="toc?.length" :toc="toc" mode="sidebar" />
    </div>
  </div>
</template>
