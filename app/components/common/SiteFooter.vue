<script setup lang="ts">
const { data: site } = await useSiteData()

const runningDays = computed(() => calcRunningDays(site.value?.settings.startDate))
</script>

<template>
  <footer
    class="mt-20 text-neutral-700 bg-white border-t dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800"
  >
    <div
      class="container flex flex-col items-center justify-center py-8 mx-auto px-7 max-w-7xl sm:flex-row gap-y-3"
    >
      <NuxtLink
        to="/"
        class="flex items-center space-x-2 text-base font-semibold text-black dark:text-white"
      >
        <img
          v-if="site?.settings.logoUrl"
          :src="site.settings.logoUrl"
          :alt="site.settings.siteName"
          class="size-5 rounded object-cover"
        />
        <Icon v-else name="ri:terminal-box-line" class="size-4" />
        <span class="text-nowrap">{{ site?.settings.siteName || 'Maltese' }}</span>
      </NuxtLink>

      <p
        class="text-sm text-neutral-700 dark:text-neutral-300 sm:ml-4 sm:pl-4 sm:border-l sm:border-neutral-300 dark:sm:border-neutral-700"
      >
        已运行 {{ runningDays }} 天
      </p>

      <p
        class="text-sm text-neutral-700 dark:text-neutral-300 sm:ml-4 sm:pl-4 sm:border-l sm:border-neutral-300 dark:sm:border-neutral-700 text-center"
      >
        {{ site?.settings.footerCopyright || `© ${new Date().getFullYear()} All rights reserved.` }}
      </p>

      <div
        class="flex items-center gap-4 text-sm text-neutral-700 dark:text-neutral-300 sm:ml-4 sm:pl-4 sm:border-l sm:border-neutral-300 dark:sm:border-neutral-700"
      >
        <a
          href="/feed.xml"
          target="_blank"
          class="inline-flex items-center gap-1 hover:text-neutral-950 dark:hover:text-white transition-colors"
        >
          <Icon name="ri:rss-line" class="size-3.5" />
          <span>RSS</span>
        </a>
        <a
          href="/sitemap.xml"
          target="_blank"
          class="hover:text-neutral-950 dark:hover:text-white transition-colors"
        >
          Sitemap
        </a>
        <NuxtLink
          to="/admin"
          class="hover:text-neutral-950 dark:hover:text-white transition-colors"
        >
          管理
        </NuxtLink>
      </div>
    </div>
  </footer>
</template>
