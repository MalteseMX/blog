<script setup lang="ts">
import type { TocItem } from '~~/shared/types/blog'

const props = withDefaults(
  defineProps<{
    toc: TocItem[]
    mode?: 'inline' | 'sidebar'
  }>(),
  {
    mode: 'inline'
  }
)

const activeId = ref<string>(props.toc[0]?.id || '')

const activeOffset = 150
const scrollOffset = 96

function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const targetTop = target.getBoundingClientRect().top + window.scrollY - scrollOffset
  window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
  activeId.value = id
}

function sidebarIndentClass(depth: 2 | 3 | 4) {
  if (depth === 2) return 'pl-3'
  if (depth === 3) return 'pl-6'
  return 'pl-9'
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

  <!-- 宽屏文章外侧粘性目录：常驻可读，紧贴文章右边缘 -->
  <aside
    v-else-if="toc.length && mode === 'sidebar'"
    class="w-full max-w-[232px]"
    aria-label="文章章节目录"
  >
    <div
      class="flex items-center gap-1.5 pb-2.5 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500"
    >
      <Icon name="ri:list-unordered" class="size-3.5" />
      <span>目录</span>
    </div>

    <nav
      class="max-h-[calc(100vh-10rem)] overflow-y-auto thin-scrollbar border-l border-dashed border-neutral-200 dark:border-neutral-800"
    >
      <div class="flex flex-col gap-0.5">
        <button
          v-for="item in toc"
          :key="item.id"
          type="button"
          :aria-current="activeId === item.id ? 'true' : undefined"
          class="-ml-px w-full py-1.5 pr-2 text-[13px] leading-snug text-left border-l-2 transition-colors cursor-pointer bg-transparent break-words"
          :class="[
            sidebarIndentClass(item.depth),
            activeId === item.id
              ? 'border-neutral-900 dark:border-white text-neutral-950 dark:text-white font-medium'
              : 'border-transparent text-neutral-400 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700'
          ]"
          @click="scrollToId(item.id)"
        >
          {{ item.text }}
        </button>
      </div>
    </nav>
  </aside>
</template>
