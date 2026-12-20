<script setup lang="ts">
import type { FriendItem } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data, refresh } = await useAsyncData('admin-friends', () =>
  $fetch<{ friends: FriendItem[] }>('/api/admin/friends')
)

const editingId = ref<number | null>(null)
const form = reactive({
  name: '',
  description: '',
  url: '',
  avatarUrl: '',
  status: 'active' as 'active' | 'hidden',
  sortOrder: 0
})
const saving = ref(false)
const errorMsg = ref('')

function resetForm() {
  editingId.value = null
  form.name = ''
  form.description = ''
  form.url = ''
  form.avatarUrl = ''
  form.status = 'active'
  form.sortOrder = 0
}

function editFriend(f: FriendItem) {
  editingId.value = f.id
  form.name = f.name
  form.description = f.description
  form.url = f.url
  form.avatarUrl = f.avatarUrl || ''
  form.status = f.status
  form.sortOrder = f.sortOrder
}

async function saveFriend() {
  errorMsg.value = ''
  saving.value = true
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/friends/${editingId.value}`, { method: 'PUT', body: form })
    } else {
      await $fetch('/api/admin/friends', { method: 'POST', body: form })
    }
    resetForm()
    await refresh()
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '保存失败'
  } finally {
    saving.value = false
  }
}

async function removeFriend(f: FriendItem) {
  if (!window.confirm(`删除友邻「${f.name}」？`)) return
  await $fetch(`/api/admin/friends/${f.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <AdminWorkspace title="友邻管理" description="管理你的友情链接卡片">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        class="lg:col-span-5 lg:sticky lg:top-0 admin-card p-5 space-y-4"
        @submit.prevent="saveFriend"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">{{ editingId ? '编辑友邻' : '添加友邻' }}</h2>
          <button
            v-if="editingId"
            type="button"
            class="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
            @click="resetForm"
          >
            取消编辑
          </button>
        </div>

        <input v-model="form.name" type="text" required placeholder="名称 *" class="admin-input" />
        <input
          v-model="form.url"
          type="url"
          required
          placeholder="博客链接 https://... *"
          class="admin-input"
        />
        <input
          v-model="form.description"
          type="text"
          placeholder="一句话简介"
          class="admin-input"
        />

        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">头像（R2 上传或填外链）</label>
          <AdminImageUploader v-model="form.avatarUrl" label="上传头像" aspect="square" />
        </div>

        <div class="flex items-center justify-between text-xs">
          <select v-model="form.status" class="admin-input-sm !w-auto bg-white dark:bg-neutral-950">
            <option value="active">前台展示</option>
            <option value="hidden">隐藏</option>
          </select>
          <label class="inline-flex items-center gap-1.5">
            <span class="text-neutral-500">排序</span>
            <input
              v-model.number="form.sortOrder"
              type="number"
              class="admin-input-sm !w-16 text-center"
            />
          </label>
        </div>

        <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>

        <button type="submit" :disabled="saving" class="admin-btn-primary w-full !h-9">
          {{ saving ? '保存中...' : editingId ? '保存修改' : '添加友邻' }}
        </button>
      </form>

      <div class="lg:col-span-7 space-y-3">
        <div
          v-for="f in data?.friends || []"
          :key="f.id"
          class="admin-card p-4 flex items-center gap-4"
        >
          <img
            v-if="f.avatarUrl"
            :src="f.avatarUrl"
            :alt="f.name"
            class="size-12 rounded-full object-cover border border-neutral-200 dark:border-neutral-700 flex-shrink-0"
          />
          <div
            v-else
            class="size-12 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-sm font-semibold text-neutral-500 flex-shrink-0"
          >
            {{ f.name.slice(0, 1).toUpperCase() }}
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-sm truncate">{{ f.name }}</span>
              <span
                v-if="f.status === 'hidden'"
                class="px-1.5 py-0.5 text-[10px] rounded-full border border-dashed border-neutral-400 text-neutral-500"
              >
                隐藏
              </span>
            </div>
            <p class="text-xs text-neutral-500 truncate">{{ f.description || f.url }}</p>
          </div>

          <div class="flex items-center gap-1.5">
            <button type="button" class="admin-btn-icon" title="编辑友邻" @click="editFriend(f)">
              <Icon name="ri:edit-line" class="size-3.5" />
            </button>
            <button
              type="button"
              class="admin-btn-icon hover:!border-red-400 hover:!text-red-500"
              title="删除友邻"
              @click="removeFriend(f)"
            >
              <Icon name="ri:delete-bin-6-line" class="size-3.5" />
            </button>
          </div>
        </div>

        <div
          v-if="!data?.friends?.length"
          class="admin-card p-10 text-center text-xs text-neutral-400"
        >
          暂无友邻
        </div>
      </div>
    </div>
  </AdminWorkspace>
</template>
