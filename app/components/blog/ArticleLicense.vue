<script setup lang="ts">
import type { ResolvedLicense } from '~~/shared/utils/license'

const props = defineProps<{
  license: ResolvedLicense
  author: string
  slug: string
  publishedAt?: string | null
}>()

const reqUrl = useRequestURL()
const config = useRuntimeConfig()

const permalink = computed(() => {
  const base = (config.public.siteUrl || reqUrl.origin).replace(/\/+$/, '')
  return `${base}/${encodeURIComponent(props.slug)}`
})

const copied = ref(false)

async function copyPermalink() {
  try {
    await navigator.clipboard.writeText(permalink.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    // ignore
  }
}
</script>

<template>
  <aside
    aria-label="文章许可协议"
    class="mt-14 p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/30 text-xs text-neutral-600 dark:text-neutral-400"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div
        class="inline-flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-neutral-100"
      >
        <Icon
          :name="license.isCreativeCommons ? 'ri:creative-commons-line' : 'ri:copyright-line'"
          class="size-4 text-neutral-500 dark:text-neutral-400"
        />
        <span>许可协议</span>
        <span class="text-neutral-300 dark:text-neutral-700">/</span>
        <a
          v-if="license.url"
          :href="license.url"
          target="_blank"
          rel="noopener noreferrer license"
          class="inline-flex items-center gap-1 underline decoration-dashed underline-offset-4 hover:opacity-75 transition-opacity"
        >
          <span>{{ license.name }}</span>
          <Icon name="ri:external-link-line" class="size-3" />
        </a>
        <span v-else>{{ license.name }}</span>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 text-[11px] text-neutral-500 dark:text-neutral-400 hover:border-neutral-600 dark:hover:border-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
        @click="copyPermalink"
      >
        <Icon :name="copied ? 'ri:check-line' : 'ri:link'" class="size-3" />
        <span>{{ copied ? '已复制链接' : '复制链接' }}</span>
      </button>
    </div>

    <p class="mt-2.5 leading-relaxed">
      <template v-if="license.isCustom">
        {{ license.name }}
      </template>
      <template v-else-if="license.url">
        本文采用
        <a
          :href="license.url"
          target="_blank"
          rel="noopener noreferrer license"
          class="underline decoration-dashed underline-offset-4 text-neutral-900 dark:text-neutral-100 hover:opacity-75 transition-opacity"
        >
          {{ license.description }}（{{ license.name }}）
        </a>
        进行许可，转载请注明出处。
      </template>
      <template v-else> {{ license.description }}。 </template>
    </p>

    <div
      class="mt-3 pt-3 border-t border-dashed border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400"
    >
      <span>作者：{{ author }}</span>
      <span v-if="publishedAt">发布于：{{ formatChineseDate(publishedAt) }}</span>
      <span class="truncate max-w-full font-mono text-[11px]">{{ permalink }}</span>
    </div>
  </aside>
</template>
