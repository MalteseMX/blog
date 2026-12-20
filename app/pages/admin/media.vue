<script setup lang="ts">
import type { MediaItem } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data, refresh } = await useAsyncData('admin-media', () =>
  $fetch<{ media: MediaItem[] }>('/api/admin/media')
)

const { uploading, uploadError, uploadFile } = useUpload()
const { openFromContainer } = usePhotoSwipe()
const mediaGrid = ref<HTMLElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const copiedId = ref<string | null>(null)

function onPreviewImage(event: MouseEvent) {
  const target = event.target
  if (target instanceof HTMLImageElement && mediaGrid.value) {
    void openFromContainer(mediaGrid.value, target)
  }
}

async function onPickFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  for (const file of files) {
    await uploadFile(file)
  }
  input.value = ''
  await refresh()
}

async function copyText(id: string, text: string) {
  await navigator.clipboard.writeText(text)
  copiedId.value = id
  setTimeout(() => {
    if (copiedId.value === id) copiedId.value = null
  }, 1600)
}

async function removeMedia(item: MediaItem) {
  if (!window.confirm(`确定从 Cloudflare R2 和数据库中删除「${item.filename}」吗？`)) return
  await $fetch(`/api/admin/media/${item.id}`, { method: 'DELETE' })
  await refresh()
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
</script>

<template>
  <AdminWorkspace title="R2 媒体库" description="管理存储在 Cloudflare R2 中的图片与资源">
    <template #actions>
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        multiple
        class="hidden"
        @change="onPickFiles"
      />
      <button
        type="button"
        :disabled="uploading"
        class="admin-btn-primary"
        @click="fileInput?.click()"
      >
        <Icon
          :name="uploading ? 'ri:loader-4-line' : 'ri:upload-cloud-2-line'"
          class="size-3.5"
          :class="uploading ? 'animate-spin' : ''"
        />
        <span>{{ uploading ? '上传中...' : '上传图片到 R2' }}</span>
      </button>
    </template>

    <div class="space-y-5">
      <p v-if="uploadError" class="text-xs text-red-500">{{ uploadError }}</p>

      <div
        v-if="data?.media?.length"
        ref="mediaGrid"
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        <div
          v-for="item in data.media"
          :key="item.id"
          class="admin-card overflow-hidden flex flex-col"
        >
          <div class="aspect-[16/10] bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
            <img
              :src="item.url"
              :alt="item.filename"
              loading="lazy"
              class="w-full h-full object-cover cursor-zoom-in"
              @click="onPreviewImage"
            />
          </div>
          <div class="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
            <div>
              <p class="text-xs font-medium truncate" :title="item.filename">{{ item.filename }}</p>
              <p class="text-[11px] text-neutral-400">
                {{ formatSize(item.size) }} · {{ formatChineseDate(item.createdAt) }}
              </p>
            </div>
            <div class="flex items-center gap-1.5 text-[11px]">
              <button
                type="button"
                class="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-600 cursor-pointer"
                @click="copyText(item.id + '-url', item.url)"
              >
                <Icon
                  :name="copiedId === item.id + '-url' ? 'ri:check-line' : 'ri:link'"
                  class="size-3.5"
                />
                <span>{{ copiedId === item.id + '-url' ? '已复制' : 'URL' }}</span>
              </button>
              <button
                type="button"
                class="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-600 cursor-pointer"
                @click="copyText(item.id + '-md', `![${item.filename}](${item.url})`)"
              >
                <Icon
                  :name="copiedId === item.id + '-md' ? 'ri:check-line' : 'ri:markdown-line'"
                  class="size-3.5"
                />
                <span>{{ copiedId === item.id + '-md' ? '已复制' : 'MD' }}</span>
              </button>
              <button
                type="button"
                class="admin-btn-icon !size-7 hover:!border-red-400 hover:!text-red-500"
                title="删除"
                @click="removeMedia(item)"
              >
                <Icon name="ri:delete-bin-6-line" class="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="admin-card p-12 text-center text-sm text-neutral-400">
        还没有上传任何图片，点击右上角上传或直接在文章编辑器里粘贴截图。
      </div>
    </div>
  </AdminWorkspace>
</template>
