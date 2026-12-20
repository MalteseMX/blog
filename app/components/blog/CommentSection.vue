<script setup lang="ts">
import type { CommentNode } from '~~/shared/types/blog'

const props = defineProps<{
  slug: string
}>()

const { user, loggedIn } = useUserSession()

const { data, refresh } = await useAsyncData(
  () => `comments-${props.slug}`,
  () =>
    $fetch<{ total: number; comments: CommentNode[] }>(
      `/api/posts/${encodeURIComponent(props.slug)}/comments`
    )
)

const form = reactive({
  authorName: '',
  authorEmail: '',
  authorUrl: '',
  contentMd: '',
  websiteHp: ''
})

const replyTarget = ref<CommentNode | null>(null)
const activeTab = ref<'write' | 'preview'>('write')
const previewHtml = ref('')
const previewLoading = ref(false)
const submitting = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const VISITOR_STORAGE_KEY = 'blog_comment_visitor'

onMounted(() => {
  if (loggedIn.value && user.value) {
    form.authorName = (user.value as any).name || ''
    form.authorEmail = (user.value as any).email || ''
    return
  }
  try {
    const saved = localStorage.getItem(VISITOR_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      form.authorName = parsed.authorName || ''
      form.authorEmail = parsed.authorEmail || ''
      form.authorUrl = parsed.authorUrl || ''
    }
  } catch {
    // 忽略损坏的本地缓存
  }
})

async function switchTab(tab: 'write' | 'preview') {
  activeTab.value = tab
  if (tab === 'preview') {
    if (!form.contentMd.trim()) {
      previewHtml.value = '<p class="text-neutral-400">暂无内容可预览</p>'
      return
    }
    previewLoading.value = true
    try {
      const res = await $fetch<{ html: string }>('/api/comments/preview', {
        method: 'POST',
        body: { contentMd: form.contentMd }
      })
      previewHtml.value = res.html
    } finally {
      previewLoading.value = false
    }
  }
}

function handleReply(comment: CommentNode) {
  replyTarget.value = comment
  nextTick(() => {
    document.getElementById('comment-textarea')?.focus()
  })
}

async function submitComment() {
  errorMsg.value = ''
  successMsg.value = ''
  submitting.value = true

  try {
    const res = await $fetch<{ status: 'approved' | 'pending' }>(
      `/api/posts/${encodeURIComponent(props.slug)}/comments`,
      {
        method: 'POST',
        body: {
          authorName: form.authorName,
          authorEmail: form.authorEmail,
          authorUrl: form.authorUrl,
          contentMd: form.contentMd,
          parentId: replyTarget.value?.id || null,
          websiteHp: form.websiteHp
        }
      }
    )

    if (!loggedIn.value) {
      localStorage.setItem(
        VISITOR_STORAGE_KEY,
        JSON.stringify({
          authorName: form.authorName,
          authorEmail: form.authorEmail,
          authorUrl: form.authorUrl
        })
      )
    }

    form.contentMd = ''
    replyTarget.value = null
    activeTab.value = 'write'

    if (res.status === 'pending') {
      successMsg.value = '评论已提交，等待博主审核通过后显示。'
    } else {
      successMsg.value = '评论发表成功！'
      await refresh()
    }
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || '发表失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="mt-20 pt-10 border-t border-dashed border-neutral-300 dark:border-neutral-700">
    <div class="flex items-center justify-between mb-6">
      <h2
        class="inline-flex items-center gap-2 text-lg font-bold text-neutral-900 dark:text-neutral-100"
      >
        <Icon name="ri:chat-3-line" class="size-5" />
        <span>评论</span>
        <span class="text-sm font-normal text-neutral-500 dark:text-neutral-400">
          ({{ data?.total ?? 0 }})
        </span>
      </h2>
    </div>

    <!-- 评论输入卡片 -->
    <form
      class="p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/80 dark:bg-neutral-950/80 space-y-4"
      @submit.prevent="submitComment"
    >
      <!-- 回复提示 -->
      <div
        v-if="replyTarget"
        class="flex items-center justify-between px-3 py-2 text-xs rounded-xl bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300"
      >
        <span>
          正在回复 <strong>@{{ replyTarget.authorName }}</strong>
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
          @click="replyTarget = null"
        >
          <Icon name="ri:close-line" class="size-3.5" />
          <span>取消</span>
        </button>
      </div>

      <!-- 访客信息（博主已登录时显示身份提示） -->
      <div
        v-if="loggedIn"
        class="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400"
      >
        <Icon name="ri:verified-badge-fill" class="size-4 text-neutral-900 dark:text-white" />
        <span
          >当前将以博主身份（<strong>{{ form.authorName }}</strong
          >）发表回复</span
        >
      </div>
      <div v-else class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          v-model="form.authorName"
          type="text"
          required
          placeholder="昵称 *"
          class="px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600 dark:focus:border-neutral-400"
        />
        <input
          v-model="form.authorEmail"
          type="email"
          required
          placeholder="邮箱 *（不会公开）"
          class="px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600 dark:focus:border-neutral-400"
        />
        <input
          v-model="form.authorUrl"
          type="text"
          placeholder="网站（选填）"
          class="px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600 dark:focus:border-neutral-400"
        />
      </div>

      <!-- 蜜罐隐藏字段 -->
      <input
        v-model="form.websiteHp"
        type="text"
        tabindex="-1"
        autocomplete="off"
        class="hidden"
        aria-hidden="true"
      />

      <!-- 编辑/预览切换 -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <div class="inline-flex items-center gap-1 text-xs">
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              :class="
                activeTab === 'write'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              "
              @click="switchTab('write')"
            >
              <Icon name="ri:edit-line" class="size-3.5" />
              <span>编写</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              :class="
                activeTab === 'preview'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              "
              @click="switchTab('preview')"
            >
              <Icon name="ri:eye-line" class="size-3.5" />
              <span>预览</span>
            </button>
          </div>
          <span class="text-xs text-neutral-400">支持基础 Markdown</span>
        </div>

        <textarea
          v-if="activeTab === 'write'"
          id="comment-textarea"
          v-model="form.contentMd"
          required
          rows="4"
          placeholder="写下你的想法..."
          class="w-full px-3.5 py-3 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600 dark:focus:border-neutral-400 resize-y"
        />

        <div
          v-else
          class="min-h-[112px] px-3.5 py-3 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 prose prose-sm max-w-none dark:prose-invert"
        >
          <span v-if="previewLoading" class="text-neutral-400">渲染中...</span>
          <div v-else v-html="previewHtml" />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="text-xs">
          <p v-if="errorMsg" class="text-red-500">{{ errorMsg }}</p>
          <p v-if="successMsg" class="text-emerald-600 dark:text-emerald-400">{{ successMsg }}</p>
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900 disabled:opacity-50 cursor-pointer"
        >
          <Icon
            :name="submitting ? 'ri:loader-4-line' : 'ri:send-plane-2-line'"
            class="size-4"
            :class="submitting ? 'animate-spin' : ''"
          />
          <span>{{ submitting ? '发送中...' : '发表评论' }}</span>
        </button>
      </div>
    </form>

    <!-- 评论列表 -->
    <div
      v-if="data?.comments?.length"
      class="mt-8 divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800"
    >
      <BlogCommentItem
        v-for="comment in data.comments"
        :key="comment.id"
        :comment="comment"
        @reply="handleReply"
      />
    </div>

    <p v-else class="mt-8 text-center text-sm text-neutral-400 dark:text-neutral-500">
      还没有评论，来抢第一个沙发吧。
    </p>
  </section>
</template>
