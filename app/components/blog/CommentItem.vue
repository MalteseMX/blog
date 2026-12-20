<script setup lang="ts">
import type { CommentNode } from '~~/shared/types/blog'

defineProps<{
  comment: CommentNode
  isReply?: boolean
}>()

const emit = defineEmits<{
  reply: [comment: CommentNode]
}>()

function formatTime(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="py-4" :class="isReply ? 'py-3' : ''">
    <div class="flex items-start gap-3">
      <!-- 头像 -->
      <div class="flex-shrink-0">
        <div
          class="rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center font-semibold text-neutral-600 dark:text-neutral-300 select-none overflow-hidden"
          :class="isReply ? 'size-8 text-xs' : 'size-10 text-sm'"
        >
          {{ comment.authorName.slice(0, 1).toUpperCase() }}
        </div>
      </div>

      <div class="flex-1 min-w-0">
        <!-- 头部信息 -->
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <a
            v-if="comment.authorUrl"
            :href="comment.authorUrl"
            target="_blank"
            rel="noopener noreferrer nofollow"
            class="font-semibold text-neutral-900 dark:text-neutral-100 hover:underline decoration-dashed underline-offset-4"
          >
            {{ comment.authorName }}
          </a>
          <span v-else class="font-semibold text-neutral-900 dark:text-neutral-100">
            {{ comment.authorName }}
          </span>

          <span
            v-if="comment.isAdmin"
            class="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-medium rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
          >
            <Icon name="ri:verified-badge-fill" class="size-3" />
            <span>博主</span>
          </span>

          <span class="text-neutral-400 dark:text-neutral-500">
            {{ formatTime(comment.createdAt) }}
          </span>

          <button
            type="button"
            class="ml-auto inline-flex items-center gap-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            @click="emit('reply', comment)"
          >
            <Icon name="ri:reply-line" class="size-3.5" />
            <span>回复</span>
          </button>
        </div>

        <!-- 评论正文 -->
        <div
          class="mt-2 prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-a:underline prose-a:decoration-dashed prose-a:underline-offset-4 text-neutral-700 dark:text-neutral-300 break-words"
          v-html="comment.contentHtml"
        />

        <!-- 楼中楼回复 -->
        <div
          v-if="comment.replies?.length"
          class="mt-3 pl-4 border-l border-dashed border-neutral-300 dark:border-neutral-700 divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800"
        >
          <BlogCommentItem
            v-for="child in comment.replies"
            :key="child.id"
            :comment="child"
            is-reply
            @reply="(target) => emit('reply', target)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
