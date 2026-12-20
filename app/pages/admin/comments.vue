<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

interface AdminCommentRow {
  id: string
  postId: string
  postTitle: string
  postSlug: string
  parentId: string | null
  authorName: string
  authorEmail: string
  authorUrl: string | null
  isAdmin: boolean
  contentMd: string
  contentHtml: string
  status: 'approved' | 'pending' | 'spam'
  createdAt: string
}

const statusTab = ref<'all' | 'pending' | 'approved' | 'spam'>('all')

const { data, refresh } = await useAsyncData(
  'admin-comments',
  () =>
    $fetch<{ comments: AdminCommentRow[] }>('/api/admin/comments', {
      query: statusTab.value === 'all' ? {} : { status: statusTab.value }
    }),
  { watch: [statusTab] }
)

const replyingId = ref<string | null>(null)
const replyText = ref('')
const replying = ref(false)
const { user } = useUserSession()

async function setStatus(id: string, status: 'approved' | 'pending' | 'spam') {
  await $fetch(`/api/admin/comments/${id}`, { method: 'PATCH', body: { status } })
  await refresh()
}

async function deleteComment(id: string) {
  if (!window.confirm('确定彻底删除这条评论吗？')) return
  await $fetch(`/api/admin/comments/${id}`, { method: 'DELETE' })
  await refresh()
}

async function submitAdminReply(comment: AdminCommentRow) {
  if (!replyText.value.trim()) return
  replying.value = true
  try {
    await $fetch(`/api/posts/${encodeURIComponent(comment.postSlug)}/comments`, {
      method: 'POST',
      body: {
        authorName: (user.value as any)?.name || '博主',
        authorEmail: (user.value as any)?.email || 'hi@maltese.app',
        contentMd: replyText.value,
        parentId: comment.id
      }
    })
    replyText.value = ''
    replyingId.value = null
    await refresh()
  } finally {
    replying.value = false
  }
}
</script>

<template>
  <AdminWorkspace title="评论管理" description="审核访客评论、标记垃圾或以博主身份快捷回复">
    <div class="space-y-5">
      <div class="inline-flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in [
            { value: 'all', label: '全部' },
            { value: 'pending', label: '待审核' },
            { value: 'approved', label: '已通过' },
            { value: 'spam', label: '垃圾评论' }
          ] as const"
          :key="tab.value"
          type="button"
          class="admin-tab"
          :class="
            statusTab === tab.value
              ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900 font-medium'
              : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:border-neutral-500'
          "
          @click="statusTab = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="space-y-3">
        <div v-for="c in data?.comments || []" :key="c.id" class="admin-card p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-sm text-neutral-900 dark:text-neutral-100">{{
                c.authorName
              }}</span>
              <span
                v-if="c.isAdmin"
                class="px-1.5 py-0.5 text-[10px] rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
              >
                博主
              </span>
              <span class="text-neutral-400">{{ c.authorEmail }}</span>
              <span class="text-neutral-400">·</span>
              <NuxtLink
                :to="`/${c.postSlug}`"
                target="_blank"
                class="hover:underline decoration-dashed underline-offset-4 text-neutral-600 dark:text-neutral-300"
              >
                《{{ c.postTitle }}》
              </NuxtLink>
            </div>

            <div class="flex items-center gap-2">
              <span
                class="px-2 py-0.5 text-[11px] rounded-full border border-dashed"
                :class="
                  c.status === 'approved'
                    ? 'border-emerald-400 text-emerald-600 dark:text-emerald-400'
                    : c.status === 'pending'
                      ? 'border-amber-400 text-amber-600 dark:text-amber-400'
                      : 'border-red-400 text-red-500'
                "
              >
                {{
                  c.status === 'approved' ? '已通过' : c.status === 'pending' ? '待审核' : '垃圾'
                }}
              </span>
              <span class="text-neutral-400">{{ formatChineseDate(c.createdAt) }}</span>
            </div>
          </div>

          <div
            class="prose prose-sm max-w-none dark:prose-invert text-neutral-700 dark:text-neutral-300"
            v-html="c.contentHtml"
          />

          <div class="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <button
              v-if="c.status !== 'approved'"
              type="button"
              class="admin-btn-secondary !border-emerald-400 !text-emerald-600 dark:!text-emerald-400"
              @click="setStatus(c.id, 'approved')"
            >
              <Icon name="ri:check-line" class="size-3.5" />通过
            </button>
            <button
              v-if="c.status !== 'spam'"
              type="button"
              class="admin-btn-secondary hover:!border-amber-400 hover:!text-amber-600"
              @click="setStatus(c.id, 'spam')"
            >
              <Icon name="ri:spam-2-line" class="size-3.5" />标为垃圾
            </button>
            <button
              type="button"
              class="admin-btn-secondary"
              @click="replyingId = replyingId === c.id ? null : c.id"
            >
              <Icon name="ri:reply-line" class="size-3.5" />回复
            </button>
            <button
              type="button"
              class="admin-btn-icon hover:!border-red-400 hover:!text-red-500 ml-auto"
              title="删除评论"
              @click="deleteComment(c.id)"
            >
              <Icon name="ri:delete-bin-6-line" class="size-4" />
            </button>
          </div>

          <!-- 快捷回复框 -->
          <div
            v-if="replyingId === c.id"
            class="pt-3 border-t border-dashed border-neutral-200 dark:border-neutral-800 space-y-2"
          >
            <textarea
              v-model="replyText"
              rows="3"
              placeholder="以博主身份回复该评论（支持 Markdown）..."
              class="admin-input-sm"
            />
            <div class="flex justify-end gap-2">
              <button type="button" class="admin-btn-secondary" @click="replyingId = null">
                取消
              </button>
              <button
                type="button"
                :disabled="replying"
                class="admin-btn-primary"
                @click="submitAdminReply(c)"
              >
                {{ replying ? '发送中...' : '发送回复' }}
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="!data?.comments?.length"
          class="admin-card p-12 text-center text-sm text-neutral-500"
        >
          暂无评论记录。
        </div>
      </div>
    </div>
  </AdminWorkspace>
</template>
