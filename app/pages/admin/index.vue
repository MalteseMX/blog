<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data, refresh } = await useAsyncData('admin-stats', () =>
  $fetch<{
    counts: {
      posts: number
      drafts: number
      views: number
      comments: number
      pendingComments: number
      media: number
      projects: number
      friends: number
    }
    recentDrafts: Array<{ id: string; title: string; slug: string; updatedAt: string }>
    recentPendingComments: Array<{
      id: string
      authorName: string
      contentMd: string
      createdAt: string
      postTitle: string
      postSlug: string
    }>
  }>('/api/admin/stats')
)

async function approveComment(id: string) {
  await $fetch(`/api/admin/comments/${id}`, { method: 'PATCH', body: { status: 'approved' } })
  await refresh()
}
</script>

<template>
  <AdminWorkspace title="概览" description="博客运行状态与快捷工作台">
    <template #actions>
      <NuxtLink to="/admin/posts/new" class="admin-btn-primary">
        <Icon name="ri:quill-pen-line" class="size-3.5" />
        <span>写新文章</span>
      </NuxtLink>
    </template>

    <div class="space-y-6">
      <!-- 4 张双层虚线统计卡片 -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <NuxtLink to="/admin/posts">
          <CommonDashedCard variant="post" class="p-5">
            <div class="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
              <span class="text-xs">文章总数</span>
              <Icon name="ri:article-line" class="size-4" />
            </div>
            <p class="mt-2 text-3xl font-bold">{{ data?.counts.posts ?? 0 }}</p>
            <p class="mt-1 text-xs text-neutral-500">草稿 {{ data?.counts.drafts ?? 0 }} 篇</p>
          </CommonDashedCard>
        </NuxtLink>

        <NuxtLink to="/admin/comments">
          <CommonDashedCard variant="post" class="p-5">
            <div class="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
              <span class="text-xs">评论总数</span>
              <Icon name="ri:chat-3-line" class="size-4" />
            </div>
            <p class="mt-2 text-3xl font-bold">{{ data?.counts.comments ?? 0 }}</p>
            <p
              class="mt-1 text-xs"
              :class="
                (data?.counts.pendingComments || 0) > 0
                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                  : 'text-neutral-500'
              "
            >
              待审核 {{ data?.counts.pendingComments ?? 0 }} 条
            </p>
          </CommonDashedCard>
        </NuxtLink>

        <NuxtLink to="/admin/media">
          <CommonDashedCard variant="post" class="p-5">
            <div class="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
              <span class="text-xs">R2 媒体文件</span>
              <Icon name="ri:image-2-line" class="size-4" />
            </div>
            <p class="mt-2 text-3xl font-bold">{{ data?.counts.media ?? 0 }}</p>
            <p class="mt-1 text-xs text-neutral-500">
              项目 {{ data?.counts.projects ?? 0 }} · 友邻 {{ data?.counts.friends ?? 0 }}
            </p>
          </CommonDashedCard>
        </NuxtLink>

        <CommonDashedCard variant="post" :interactive="false" class="p-5">
          <div class="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span class="text-xs">文章总阅读</span>
            <Icon name="ri:eye-line" class="size-4" />
          </div>
          <p class="mt-2 text-3xl font-bold">{{ data?.counts.views ?? 0 }}</p>
          <p class="mt-1 text-xs text-neutral-500">PostgreSQL + CF Workers</p>
        </CommonDashedCard>
      </div>

      <!-- 最近草稿 + 待审核评论 -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="admin-card p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Icon name="ri:draft-line" class="size-4" />
              <span>最近草稿</span>
            </h2>
            <NuxtLink
              to="/admin/posts/new"
              class="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            >
              + 新建
            </NuxtLink>
          </div>

          <div
            v-if="data?.recentDrafts?.length"
            class="divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800"
          >
            <NuxtLink
              v-for="draft in data.recentDrafts"
              :key="draft.id"
              :to="`/admin/posts/${draft.id}`"
              class="flex items-center justify-between py-2.5 text-sm group"
            >
              <span class="truncate group-hover:underline decoration-dashed underline-offset-4">{{
                draft.title
              }}</span>
              <span class="text-xs text-neutral-400 flex-shrink-0 ml-3">{{
                formatChineseDate(draft.updatedAt)
              }}</span>
            </NuxtLink>
          </div>
          <p v-else class="py-6 text-center text-xs text-neutral-400">暂无草稿</p>
        </div>

        <div class="admin-card p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Icon name="ri:chat-check-line" class="size-4" />
              <span>待审核评论</span>
            </h2>
            <NuxtLink
              to="/admin/comments"
              class="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            >
              全部 →
            </NuxtLink>
          </div>

          <div
            v-if="data?.recentPendingComments?.length"
            class="divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800"
          >
            <div v-for="c in data.recentPendingComments" :key="c.id" class="py-3 space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium">
                  {{ c.authorName }} · <span class="text-neutral-400">{{ c.postTitle }}</span>
                </span>
                <button
                  type="button"
                  class="px-2.5 py-0.5 text-[11px] rounded-full border border-dashed border-neutral-400 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900 transition-colors cursor-pointer"
                  @click="approveComment(c.id)"
                >
                  通过
                </button>
              </div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                {{ c.contentMd }}
              </p>
            </div>
          </div>
          <p v-else class="py-6 text-center text-xs text-neutral-400">没有待审核评论</p>
        </div>
      </div>
    </div>
  </AdminWorkspace>
</template>
