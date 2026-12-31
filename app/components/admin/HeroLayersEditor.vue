<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { HeroAvatarLayer } from '~~/shared/types/blog'

const props = defineProps<{
  modelValue: HeroAvatarLayer[]
  alt?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [layers: HeroAvatarLayer[]]
}>()

const { uploading, uploadError, uploadFile } = useUpload()
const uploadingIndex = ref<number | null>(null)
const fileInputs = new Map<number, HTMLInputElement>()

function setFileInput(idx: number, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLInputElement) {
    fileInputs.set(idx, el)
  } else {
    fileInputs.delete(idx)
  }
}

function updateLayers(next: HeroAvatarLayer[]) {
  emit('update:modelValue', next)
}

function addLayer() {
  const count = props.modelValue.length
  if (count >= 10) return
  const defaultDepth = count === 0 ? -0.4 : Number((0.4 + (count - 1) * 0.6).toFixed(1))
  updateLayers([
    ...props.modelValue,
    {
      url: '',
      depth: Math.min(2.4, defaultDepth),
      overflow: count >= 2
    }
  ])
}

function removeLayer(idx: number) {
  const next = props.modelValue.slice()
  next.splice(idx, 1)
  updateLayers(next)
}

function moveLayer(idx: number, delta: -1 | 1) {
  const target = idx + delta
  if (target < 0 || target >= props.modelValue.length) return
  const next = props.modelValue.slice()
  const [item] = next.splice(idx, 1)
  next.splice(target, 0, item!)
  updateLayers(next)
}

function patchLayer(idx: number, partial: Partial<HeroAvatarLayer>) {
  const next = props.modelValue.map((layer, i) => (i === idx ? { ...layer, ...partial } : layer))
  updateLayers(next)
}

async function onFileChange(idx: number, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadingIndex.value = idx
  try {
    const uploaded = await uploadFile(file)
    if (uploaded) {
      patchLayer(idx, { url: uploaded.url })
    }
  } finally {
    uploadingIndex.value = null
    input.value = ''
  }
}
</script>

<template>
  <div class="admin-card p-6 space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold">首页右侧分层图片</h2>
        <p class="text-xs text-neutral-500">
          按顺序从底层到顶层叠加，支持透明 PNG；鼠标移动时各层按视差深度产生位移
        </p>
      </div>
      <button
        type="button"
        :disabled="modelValue.length >= 10"
        class="admin-btn-secondary"
        @click="addLayer"
      >
        <Icon name="ri:stack-line" class="size-3.5" />
        <span>添加图层</span>
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-7 space-y-3">
        <div
          v-for="(layer, idx) in modelValue"
          :key="idx"
          class="p-3.5 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/40 dark:bg-neutral-900/30 space-y-3"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-xs font-medium">
              <span
                class="inline-flex items-center justify-center h-5 px-2 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 text-[11px] text-neutral-500"
              >
                L{{ idx + 1 }}
              </span>
              <span class="text-neutral-600 dark:text-neutral-300">
                {{ idx === 0 ? '底层' : idx === modelValue.length - 1 ? '顶层' : '中层' }}
              </span>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                :disabled="idx === 0"
                class="admin-btn-icon !size-7 disabled:opacity-35"
                title="下移一层（更靠后）"
                @click="moveLayer(idx, -1)"
              >
                <Icon name="ri:arrow-up-line" class="size-3.5" />
              </button>
              <button
                type="button"
                :disabled="idx === modelValue.length - 1"
                class="admin-btn-icon !size-7 disabled:opacity-35"
                title="上移一层（更靠前）"
                @click="moveLayer(idx, 1)"
              >
                <Icon name="ri:arrow-down-line" class="size-3.5" />
              </button>
              <button
                type="button"
                class="admin-btn-icon !size-7 hover:!border-red-400 hover:!text-red-500"
                title="删除图层"
                @click="removeLayer(idx)"
              >
                <Icon name="ri:delete-bin-6-line" class="size-3.5" />
              </button>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <div
              class="size-14 flex-shrink-0 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 overflow-hidden flex items-center justify-center"
              style="
                background-image:
                  linear-gradient(45deg, rgba(163, 163, 163, 0.14) 25%, transparent 25%),
                  linear-gradient(-45deg, rgba(163, 163, 163, 0.14) 25%, transparent 25%),
                  linear-gradient(45deg, transparent 75%, rgba(163, 163, 163, 0.14) 75%),
                  linear-gradient(-45deg, transparent 75%, rgba(163, 163, 163, 0.14) 75%);
                background-size: 12px 12px;
                background-position:
                  0 0,
                  0 6px,
                  6px -6px,
                  -6px 0;
              "
            >
              <img
                v-if="layer.url"
                :src="layer.url"
                :alt="`图层 ${idx + 1}`"
                class="size-full object-contain"
              />
              <Icon v-else name="ri:image-add-line" class="size-5 text-neutral-400" />
            </div>

            <div class="flex-1 min-w-0 flex items-center gap-2">
              <input
                :value="layer.url"
                type="text"
                placeholder="图片 URL 或点击右侧上传（支持透明 PNG）"
                class="admin-input-sm flex-1 min-w-0"
                @input="patchLayer(idx, { url: ($event.target as HTMLInputElement).value })"
              />
              <input
                :ref="(el) => setFileInput(idx, el)"
                type="file"
                accept="image/*"
                class="hidden"
                @change="onFileChange(idx, $event)"
              />
              <button
                type="button"
                :disabled="uploading"
                class="admin-btn-secondary !h-8 !px-3 flex-shrink-0"
                @click="fileInputs.get(idx)?.click()"
              >
                <Icon
                  :name="
                    uploading && uploadingIndex === idx
                      ? 'ri:loader-4-line'
                      : 'ri:upload-cloud-2-line'
                  "
                  class="size-3.5"
                  :class="uploading && uploadingIndex === idx ? 'animate-spin' : ''"
                />
                <span>上传</span>
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs">
            <label class="flex items-center gap-2.5 flex-1 min-w-44">
              <span class="text-neutral-500 flex-shrink-0">视差深度</span>
              <input
                :value="layer.depth"
                type="range"
                min="-2"
                max="3"
                step="0.1"
                class="flex-1 accent-neutral-900 dark:accent-white cursor-pointer"
                @input="
                  patchLayer(idx, { depth: Number(($event.target as HTMLInputElement).value) })
                "
              />
              <span
                class="w-9 text-right font-mono text-[11px] text-neutral-600 dark:text-neutral-300"
              >
                {{ layer.depth > 0 ? `+${layer.depth.toFixed(1)}` : layer.depth.toFixed(1) }}
              </span>
            </label>

            <label
              class="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 cursor-pointer select-none"
            >
              <input
                :checked="Boolean(layer.overflow)"
                type="checkbox"
                class="accent-neutral-900 dark:accent-white"
                @change="patchLayer(idx, { overflow: ($event.target as HTMLInputElement).checked })"
              />
              <span>浮出画框</span>
            </label>
          </div>
        </div>

        <div
          v-if="!modelValue.length"
          class="p-8 text-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-xs text-neutral-400 space-y-2"
        >
          <p>还没有配置图片图层，点击右上角「添加图层」上传背景、主体与前景图片。</p>
        </div>

        <p v-if="uploadError" class="text-xs text-red-500">{{ uploadError }}</p>
      </div>

      <div class="lg:col-span-5 flex flex-col items-center gap-3 pt-2">
        <div class="w-full max-w-64 p-4">
          <BlogHeroAvatar :layers="modelValue" :alt="alt" scope="self" />
        </div>
        <p class="text-[11px] text-neutral-400">在预览图上移动鼠标查看层级视差效果</p>
      </div>
    </div>
  </div>
</template>
