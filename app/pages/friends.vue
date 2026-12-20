<script setup lang="ts">
import type { FriendItem } from '~~/shared/types/blog'

const { data: site } = await useSiteData()
const { data } = await useAsyncData('all-friends', () =>
  $fetch<{ friends: FriendItem[] }>('/api/friends')
)

useHead(() => ({
  title: `友邻 · ${site.value?.settings.siteName || 'Maltese'}`
}))
</script>

<template>
  <section class="relative z-20 max-w-4xl mx-auto my-12 px-7 lg:px-0">
    <div class="w-full mx-auto">
      <h1
        class="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl lg:text-4xl"
      >
        友邻
      </h1>
    </div>

    <div v-if="data?.friends?.length" class="grid w-full grid-cols-1 gap-5 my-8 sm:grid-cols-2">
      <BlogFriendCard v-for="friend in data.friends" :key="friend.id" :friend="friend" />
    </div>

    <div
      v-else
      class="my-8 p-10 text-center text-sm rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
    >
      暂未添加友邻链接，可在后台「友邻管理」中添加。
    </div>
  </section>
</template>
