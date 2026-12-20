<script setup lang="ts">
import type { ProjectItem } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data, refresh } = await useAsyncData('admin-projects', () =>
  $fetch<{ projects: ProjectItem[] }>('/api/admin/projects')
)

const editingId = ref<number | null>(null)
const form = reactive({
  title: '',
  description: '',
  url: '',
  coverUrl: '',
  featured: true,
  sortOrder: 0
})
const saving = ref(false)
const errorMsg = ref('')

function resetForm() {
  editingId.value = null
  form.title = ''
  form.description = ''
  form.url = ''
  form.coverUrl = ''
  form.featured = true
  form.sortOrder = 0
}

function editProject(p: ProjectItem) {
  editingId.value = p.id
  form.title = p.title
  form.description = p.description
  form.url = p.url
  form.coverUrl = p.coverUrl || ''
  form.featured = p.featured
  form.sortOrder = p.sortOrder
}

async function saveProject() {
  errorMsg.value = ''
  saving.value = true
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/projects/${editingId.value}`, { method: 'PUT', body: form })
    } else {
      await $fetch('/api/admin/projects', { method: 'POST', body: form })
    }
    resetForm()
    await refresh()
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '保存失败'
  } finally {
    saving.value = false
  }
}

async function removeProject(p: ProjectItem) {
  if (!window.confirm(`删除项目「${p.title}」？`)) return
  await $fetch(`/api/admin/projects/${p.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl font-bold tracking-tight">项目管理</h1>
      <p class="mt-1 text-sm text-neutral-500">
        展示你的开源作品与产品，勾选「首页精选」将在首页呈现
      </p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        class="lg:col-span-5 lg:sticky lg:top-8 p-5 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 space-y-4"
        @submit.prevent="saveProject"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">{{ editingId ? '编辑项目' : '添加项目' }}</h2>
          <button
            v-if="editingId"
            type="button"
            class="text-xs text-neutral-500 cursor-pointer"
            @click="resetForm"
          >
            取消编辑
          </button>
        </div>

        <input
          v-model="form.title"
          type="text"
          required
          placeholder="项目名称 *"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />
        <input
          v-model="form.url"
          type="url"
          required
          placeholder="项目链接 https://... *"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />
        <input
          v-model="form.description"
          type="text"
          placeholder="一句话简介"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        />

        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">16:9 封面图（R2）</label>
          <AdminImageUploader v-model="form.coverUrl" label="上传封面" aspect="video" />
        </div>

        <div class="flex items-center justify-between gap-4 text-xs">
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input
              v-model="form.featured"
              type="checkbox"
              class="accent-neutral-900 dark:accent-white"
            />
            <span>首页精选展示</span>
          </label>
          <label class="inline-flex items-center gap-1.5">
            <span class="text-neutral-500">排序</span>
            <input
              v-model.number="form.sortOrder"
              type="number"
              class="w-16 px-2 py-1 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent text-center"
            />
          </label>
        </div>

        <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>

        <button
          type="submit"
          :disabled="saving"
          class="w-full px-4 py-2 text-xs font-semibold rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 cursor-pointer disabled:opacity-50"
        >
          {{ saving ? '保存中...' : editingId ? '保存修改' : '添加项目' }}
        </button>
      </form>

      <div class="lg:col-span-7 space-y-3">
        <div
          v-for="p in data?.projects || []"
          :key="p.id"
          class="p-4 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 flex items-center gap-4"
        >
          <img
            v-if="p.coverUrl"
            :src="p.coverUrl"
            :alt="p.title"
            class="w-24 aspect-[16/9] rounded-lg object-cover border border-neutral-200 dark:border-neutral-800 flex-shrink-0"
          />
          <div
            v-else
            class="w-24 aspect-[16/9] rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-neutral-400 flex-shrink-0"
          >
            <Icon name="ri:code-box-line" class="size-6" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-sm truncate">{{ p.title }}</span>
              <span
                v-if="p.featured"
                class="px-1.5 py-0.5 text-[10px] rounded-full border border-dashed border-neutral-400 text-neutral-500"
                >首页</span
              >
            </div>
            <p class="text-xs text-neutral-500 truncate">{{ p.description }}</p>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="p-1.5 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-600 cursor-pointer"
              @click="editProject(p)"
            >
              <Icon name="ri:edit-line" class="size-3.5" />
            </button>
            <button
              type="button"
              class="p-1.5 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500 hover:border-red-400 hover:text-red-500 cursor-pointer"
              @click="removeProject(p)"
            >
              <Icon name="ri:delete-bin-6-line" class="size-3.5" />
            </button>
          </div>
        </div>

        <div
          v-if="!data?.projects?.length"
          class="p-10 text-center text-xs rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-400"
        >
          暂无项目
        </div>
      </div>
    </div>
  </div>
</template>
