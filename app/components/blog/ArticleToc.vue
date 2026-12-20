<script setup lang="ts">
import type { TocItem } from '~~/shared/types/blog'

const props = withDefaults(
  defineProps<{
    toc: TocItem[]
    mode?: 'inline' | 'floating'
  }>(),
  {
    mode: 'inline'
  }
)

const activeId = ref<string>(props.toc[0]?.id || '')
const hovered = ref(false)

const activeOffset = 150
const scrollOffset = 96

function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const targetTop = target.getBoundingClientRect().top + window.scrollY - scrollOffset
  window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
  activeId.value = id
}

function lineWidthClass(depth: 2 | 3 | 4) {
  if (depth === 2) return 'w-7'
  if (depth === 3) return 'w-5'
  return 'w-3'
}

function floatingIndentClass(depth: 2 | 3 | 4) {
  if (depth === 2) return 'pl-2'
  if (depth === 3) return 'pl-5'
  return 'pl-8'
}

function inlineIndentClass(depth: 2 | 3 | 4) {
  if (depth === 2) return 'ml-4'
  if (depth === 3) return 'ml-10'
  return 'ml-16'
}

let ticking = false

function syncActive() {
  const headings = props.toc
    .map((item) => document.getElementById(item.id))
    .filter((el): el is HTMLElement => Boolean(el))

  if (!headings.length) return

  let candidate = headings[0]!
  for (const h of headings) {
    if (h.getBoundingClientRect().top - activeOffset <= 0) {
      candidate = h
    } else {
      break
    }
  }
  activeId.value = candidate.id
}

function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    syncActive()
    ticking = false
  })
}

onMounted(() => {
  if (!props.toc.length) return
  const hash = decodeURIComponent(window.location.hash.replace('#', ''))
  if (hash && props.toc.some((t) => t.id === hash)) {
    activeId.value = hash
  }
  syncActive()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <!-- 窄屏文首折叠目录 -->
  <div v-if="toc.length && mode === 'inline'" class="w-full max-w-2xl mx-auto mb-10">
    <details
      class="group border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl"
    >
      <summary
        class="flex items-center justify-between px-4 py-3 cursor-pointer select-none list-none"
      >
        <span
          class="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-neutral-500 dark:text-neutral-400"
        >
          <Icon name="ri:list-unordered" class="size-3.5" />
          <span>目录</span>
        </span>
        <span class="inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
          <span class="group-open:hidden">展开</span>
          <span class="hidden group-open:inline">收起</span>
          <Icon
            name="ri:arrow-down-s-line"
            class="size-4 transition-transform duration-200 group-open:rotate-180"
          />
        </span>
      </summary>
      <nav
        aria-label="文章目录"
        class="mt-1 px-4 pb-4 space-y-2 text-sm text-neutral-600 dark:text-neutral-300"
      >
        <button
          v-for="item in toc"
          :key="item.id"
          type="button"
          class="list-item leading-relaxed transition-colors hover:text-neutral-900 dark:hover:text-white text-left bg-transparent border-0 p-0 cursor-pointer"
          :class="[
            inlineIndentClass(item.depth),
            activeId === item.id ? 'text-neutral-900 dark:text-white font-semibold' : ''
          ]"
          @click="scrollToId(item.id)"
        >
          {{ item.text }}
        </button>
      </nav>
    </details>
  </div>

  <!-- 宽屏视口最右侧悬浮目录：完全独立于文章正文显示区之外 -->
  <aside
    v-else-if="toc.length && mode === 'floating'"
    class="hidden xl:flex fixed top-28 right-5 2xl:right-8 z-40 flex-col items-end"
    aria-label="文章章节导航"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <!-- 静息态：靠右边缘的极简三档横线缩略图 -->
    <div
      class="flex flex-col items-end gap-2.5 py-2 px-2 rounded-xl transition-opacity duration-200"
      :class="hovered ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    >
      <button
        v-for="item in toc"
        :key="item.id"
        type="button"
        :aria-label="`跳转到 ${item.text}`"
        class="py-0.5 cursor-pointer bg-transparent border-0 flex items-center justify-end"
        @click="scrollToId(item.id)"
      >
        <span
          class="block rounded-full transition-all duration-200"
          :class="[
            lineWidthClass(item.depth),
            activeId === item.id
              ? 'h-[4px] bg-neutral-900 dark:bg-white'
              : 'h-[3px] bg-neutral-300 dark:bg-neutral-700'
          ]"
        />
      </button>
    </div>

    <!-- 悬停展开态：靠右浮现的毛玻璃虚线章节卡片，支持独立滚屏 -->
    <nav
      class="absolute top-0 right-0 w-56 max-h-[calc(100vh-10rem)] overflow-y-auto thin-scrollbar p-3 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/92 dark:bg-neutral-950/92 backdrop-blur-xl shadow-lg transition-all duration-200 origin-top-right"
      :class="
        hovered
          ? 'opacity-100 scale-100 pointer-events-auto'
          : 'opacity-0 scale-95 pointer-events-none'
      "
    >
      <div
        class="flex items-center gap-1.5 px-2 pb-2 mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-neutral-400 border-b border-dashed border-neutral-200 dark:border-neutral-800"
      >
        <Icon name="ri:list-unordered" class="size-3.5" />
        <span>章节目录</span>
      </div>

      <div class="flex flex-col gap-0.5">
        <button
          v-for="item in toc"
          :key="item.id"
          type="button"
          :aria-current="activeId === item.id ? 'true' : undefined"
          class="w-full py-1.5 pr-2 text-xs text-left rounded-lg transition-colors cursor-pointer truncate border-l-2"
          :class="[
            floatingIndentClass(item.depth),
            activeId === item.id
              ? 'border-neutral-900 dark:border-white text-neutral-950 dark:text-white font-semibold bg-neutral-100/80 dark:bg-neutral-900'
              : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/50 dark:hover:bg-neutral-900/50'
          ]"
          @click="scrollToId(item.id)"
        >
          {{ item.text }}
        </button>
      </div>
    </nav>
  </aside>
</template>
