<script setup lang="ts">
import type { CategorySummary, TagSummary } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data, refresh } = await useAsyncData('admin-taxonomy-page', () =>
  $fetch<{ categories: CategorySummary[]; tags: TagSummary[] }>('/api/admin/taxonomy')
)

const form = reactive({
  name: '',
  slug: '',
  description: '',
  sortOrder: 0
})
const creating = ref(false)
const errorMsg = ref('')

async function createCategory() {
  errorMsg.value = ''
  creating.value = true
  try {
    await $fetch('/api/admin/categories', { method: 'POST', body: form })
    form.name = ''
    form.slug = ''
    form.description = ''
    form.sortOrder = 0
    await refresh()
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '创建失败'
  } finally {
    creating.value = false
  }
}

async function deleteCategory(cat: CategorySummary) {
  if (!window.confirm(`删除分类「${cat.name}」？（关联文章不会删除，仅清空分类）`)) return
  await $fetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' })
  await refresh()
}

async function deleteTag(tag: TagSummary) {
  if (!window.confirm(`删除标签「#${tag.name}」？`)) return
  await $fetch(`/api/admin/tags/${tag.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl font-bold tracking-tight">分类与标签</h1>
      <p class="mt-1 text-sm text-neutral-500">管理文章分类，标签可在写文章时直接回车新建</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- 新建分类 -->
      <form
        class="lg:col-span-5 lg:sticky lg:top-8 p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 space-y-4"
        @submit.prevent="createCategory"
      >
        <h2 class="text-sm font-semibold">新建分类</h2>
        <input
          v-model="form.name"
          type="text"
          required
          placeholder="分类名称，如：创作集 *"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />
        <input
          v-model="form.slug"
          type="text"
          placeholder="Slug（留空自动生成）"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />
        <input
          v-model="form.description"
          type="text"
          placeholder="一句话描述（选填）"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />
        <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>
        <button
          type="submit"
          :disabled="creating"
          class="w-full px-4 py-2 text-xs font-semibold rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 cursor-pointer disabled:opacity-50"
        >
          {{ creating ? '提交中...' : '添加分类' }}
        </button>
      </form>

      <!-- 分类与标签列表 -->
      <div class="lg:col-span-7 space-y-6">
        <div
          class="p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85"
        >
          <h2 class="text-sm font-semibold mb-3">全部分类 ({{ data?.categories?.length || 0 }})</h2>
          <div
            v-if="data?.categories?.length"
            class="divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800"
          >
            <div
              v-for="cat in data.categories"
              :key="cat.id"
              class="flex items-center justify-between py-2.5 text-sm"
            >
              <div>
                <span class="font-medium">{{ cat.name }}</span>
                <span class="ml-2 text-xs text-neutral-400"
                  >/{{ cat.slug }} · {{ cat.postCount || 0 }} 篇</span
                >
              </div>
              <button
                type="button"
                class="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                @click="deleteCategory(cat)"
              >
                <Icon name="ri:delete-bin-6-line" class="size-4" />
              </button>
            </div>
          </div>
          <p v-else class="py-4 text-xs text-neutral-400 text-center">暂无分类</p>
        </div>

        <div
          class="p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85"
        >
          <h2 class="text-sm font-semibold mb-3">全部标签 ({{ data?.tags?.length || 0 }})</h2>
          <div v-if="data?.tags?.length" class="flex flex-wrap gap-2">
            <span
              v-for="tag in data.tags"
              :key="tag.id"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-full border border-dashed border-neutral-300 dark:border-neutral-700"
            >
              <span>#{{ tag.name }} ({{ tag.postCount || 0 }})</span>
              <button
                type="button"
                class="text-neutral-400 hover:text-red-500 cursor-pointer"
                @click="deleteTag(tag)"
              >
                <Icon name="ri:close-line" class="size-3.5" />
              </button>
            </span>
          </div>
          <p v-else class="py-4 text-xs text-neutral-400 text-center">暂无标签</p>
        </div>
      </div>
    </div>
  </div>
</template>
