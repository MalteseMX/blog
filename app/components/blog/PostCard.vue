<script setup lang="ts">
import type { PostListItem } from '~~/shared/types/blog'

const props = defineProps<{
  post: PostListItem
}>()

const router = useRouter()

function onCardClick(event: MouseEvent) {
  if ((event.target as HTMLElement | null)?.closest('a')) return
  router.push(`/${props.post.slug}`)
}

function onCardKeydown(event: KeyboardEvent) {
  if (
    (event.key !== 'Enter' && event.key !== ' ') ||
    (event.target as HTMLElement | null)?.closest('a')
  )
    return
  event.preventDefault()
  router.push(`/${props.post.slug}`)
}
</script>

<template>
  <CommonDashedCard
    variant="post"
    class="px-6 py-5 md:p-7 cursor-pointer"
    tabindex="0"
    @click="onCardClick"
    @keydown="onCardKeydown"
  >
    <div class="flex items-start">
      <div class="flex-1 min-w-0">
        <h2 class="flex items-center mb-3">
          <NuxtLink
            :to="`/${post.slug}`"
            class="text-lg font-bold leading-tight tracking-tight sm:text-xl text-neutral-900 dark:text-neutral-100"
          >
            <Icon
              v-if="post.isPinned"
              name="ri:pushpin-2-line"
              class="inline-block size-4 mr-1 -mt-0.5 text-neutral-500 dark:text-neutral-400"
            />
            {{ post.title }}
          </NuxtLink>
          <CommonHoverArrow />
        </h2>

        <p class="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-3 break-words">
          {{ post.summary }}
        </p>

        <div
          class="mt-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-300 flex flex-wrap items-center gap-x-1.5 gap-y-1"
        >
          <span>{{ formatChineseDate(post.publishedAt || post.createdAt) }}</span>
          <template v-if="post.category">
            <span>·</span>
            <NuxtLink
              :to="`/category/${post.category.slug}`"
              class="hover:underline decoration-dashed underline-offset-4"
            >
              {{ post.category.name }}
            </NuxtLink>
          </template>
          <template v-if="post.tags.length">
            <span>·</span>
            <span class="inline-flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="tag in post.tags"
                :key="tag.id"
                :to="`/tag/${tag.slug}`"
                class="hover:underline decoration-dashed underline-offset-4"
              >
                #{{ tag.name }}
              </NuxtLink>
            </span>
          </template>
        </div>
      </div>

      <div v-if="post.coverUrl" class="hidden ml-4 size-32 flex-shrink-0 md:block md:ml-7">
        <img
          :src="post.coverUrl"
          :alt="post.title"
          loading="lazy"
          decoding="async"
          class="w-full h-full aspect-square object-cover rounded-xl border border-neutral-200/70 dark:border-neutral-800"
        />
      </div>
    </div>
  </CommonDashedCard>
</template>
