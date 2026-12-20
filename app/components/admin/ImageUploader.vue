<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    aspect?: 'square' | 'video'
  }>(),
  {
    label: '上传图片',
    aspect: 'video'
  }
)

const emit = defineEmits<{
  'update:modelValue': [val: string]
}>()

const { uploading, uploadError, uploadFile } = useUpload()
const { openFromContainer } = usePhotoSwipe()
const previewBox = ref<HTMLElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function onPreviewClick(event: MouseEvent) {
  const target = event.target
  if (target instanceof HTMLImageElement && previewBox.value) {
    void openFromContainer(previewBox.value, target)
  }
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const uploaded = await uploadFile(file)
  if (uploaded) {
    emit('update:modelValue', uploaded.url)
  }
  input.value = ''
}
</script>

<template>
  <div class="space-y-2">
    <div
      v-if="modelValue"
      ref="previewBox"
      class="relative group overflow-hidden rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
    >
      <img
        :src="modelValue"
        alt="预览图"
        class="w-full object-cover cursor-zoom-in"
        :class="props.aspect === 'square' ? 'aspect-square max-h-44' : 'aspect-[16/9] max-h-44'"
        @click="onPreviewClick"
      />
      <button
        type="button"
        class="absolute top-2 right-2 inline-flex items-center justify-center size-7 rounded-full bg-neutral-900/80 text-white hover:bg-red-500 transition-colors cursor-pointer"
        title="移除图片"
        @click="emit('update:modelValue', '')"
      >
        <Icon name="ri:close-line" class="size-4" />
      </button>
    </div>

    <div class="flex items-center gap-2">
      <input
        :value="modelValue"
        type="text"
        placeholder="图片 URL 或点击右侧上传到 R2"
        class="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-500"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />
      <button
        type="button"
        :disabled="uploading"
        class="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-neutral-600 dark:hover:border-neutral-400 transition-colors cursor-pointer disabled:opacity-50 flex-shrink-0"
        @click="fileInput?.click()"
      >
        <Icon
          :name="uploading ? 'ri:loader-4-line' : 'ri:upload-cloud-2-line'"
          class="size-4"
          :class="uploading ? 'animate-spin' : ''"
        />
        <span>{{ uploading ? '上传中' : label }}</span>
      </button>
    </div>

    <p v-if="uploadError" class="text-xs text-red-500">{{ uploadError }}</p>
  </div>
</template>
