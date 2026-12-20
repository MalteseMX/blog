<script setup lang="ts">
import type { ProjectItem } from '~~/shared/types/blog'

defineProps<{
  project: ProjectItem
}>()
</script>

<template>
  <a :href="project.url" target="_blank" rel="noopener noreferrer" class="block h-full">
    <CommonDashedCard variant="project" class="h-full p-5 sm:p-3">
      <div class="flex flex-col h-full">
        <div
          class="w-full overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900 aspect-[16/9] border border-neutral-200/60 dark:border-neutral-800"
        >
          <img
            v-if="project.coverUrl"
            :src="project.coverUrl"
            :alt="project.title"
            loading="lazy"
            decoding="async"
            class="w-full h-full object-cover"
          />
          <div
            v-else
            class="w-full h-full flex items-center justify-center text-neutral-400 dark:text-neutral-600"
          >
            <Icon name="ri:code-box-line" class="size-10" />
          </div>
        </div>

        <div class="w-full px-1 mt-4 mb-1 sm:mt-3">
          <div
            class="flex items-center text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100"
          >
            <span class="truncate">{{ project.title }}</span>
            <CommonHoverArrow external />
          </div>
          <p class="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400 truncate">
            {{ project.description }}
          </p>
        </div>
      </div>
    </CommonDashedCard>
  </a>
</template>
