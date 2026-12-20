<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    flush?: boolean
    as?: 'div' | 'form'
  }>(),
  {
    title: '',
    description: '',
    flush: false,
    as: 'div'
  }
)

const emit = defineEmits<{
  submit: [event: Event]
}>()

const sidebarOpen = useState('admin-sidebar-open', () => false)

function handleSubmit(event: Event) {
  if (props.as === 'form') {
    event.preventDefault()
  }
  emit('submit', event)
}
</script>

<template>
  <component
    :is="as"
    class="flex flex-col flex-1 min-h-0 h-full bg-white dark:bg-neutral-950"
    @submit="handleSubmit"
  >
    <!-- 统一工作区固定顶栏（h-14 与左侧导航顶栏精确对齐，全后台所有页面完全一致） -->
    <header
      class="flex-shrink-0 h-14 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-dashed border-neutral-300 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl z-20"
    >
      <div class="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          class="lg:hidden inline-flex items-center justify-center size-8 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 cursor-pointer flex-shrink-0"
          aria-label="切换导航菜单"
          @click="sidebarOpen = !sidebarOpen"
        >
          <Icon :name="sidebarOpen ? 'ri:close-line' : 'ri:menu-3-line'" class="size-4" />
        </button>

        <slot name="leading" />

        <slot name="title">
          <div v-if="title || description" class="flex items-baseline gap-2.5 min-w-0">
            <h1
              v-if="title"
              class="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 truncate"
            >
              {{ title }}
            </h1>
            <p
              v-if="description"
              class="hidden md:block text-xs text-neutral-400 dark:text-neutral-500 truncate"
            >
              {{ description }}
            </p>
          </div>
        </slot>
      </div>

      <div class="flex items-center gap-2 flex-shrink-0">
        <slot name="actions" />
      </div>
    </header>

    <!-- 工作区主内容体：普通页为唯一上下滚动区域，全铺页（如编辑器）交由内部控制 -->
    <div v-if="flush" class="flex-1 min-h-0 flex flex-col overflow-hidden">
      <slot />
    </div>
    <div v-else class="flex-1 min-h-0 overflow-y-auto thin-scrollbar px-5 sm:px-8 py-6 sm:py-8">
      <div class="max-w-5xl mx-auto">
        <slot />
      </div>
    </div>
  </component>
</template>
