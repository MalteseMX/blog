<script setup lang="ts">
import type { FriendItem } from '~~/shared/types/blog'

defineProps<{
  friend: FriendItem
}>()
</script>

<template>
  <a :href="friend.url" target="_blank" rel="noopener noreferrer" class="block h-full">
    <CommonDashedCard variant="friend" class="h-full p-5">
      <div class="flex items-start gap-4">
        <img
          v-if="friend.avatarUrl"
          :src="friend.avatarUrl"
          :alt="friend.name"
          loading="lazy"
          decoding="async"
          class="object-cover size-16 flex-shrink-0 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900"
        />
        <div
          v-else
          class="size-16 flex-shrink-0 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center text-neutral-500 font-semibold text-lg"
        >
          {{ friend.name.slice(0, 1).toUpperCase() }}
        </div>

        <div class="flex flex-col gap-1 min-w-0">
          <div
            class="flex items-center text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100"
          >
            <span class="truncate">{{ friend.name }}</span>
            <CommonHoverArrow external />
          </div>
          <p class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-2">
            {{ friend.description || friend.url }}
          </p>
        </div>
      </div>
    </CommonDashedCard>
  </a>
</template>
