<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    variant?: 'post' | 'project' | 'friend' | 'static'
    interactive?: boolean
  }>(),
  {
    variant: 'post',
    interactive: true
  }
)

const frontClasses = computed(() => {
  if (!props.interactive) {
    return 'bg-white dark:bg-neutral-950 border-neutral-300 dark:border-neutral-600'
  }
  if (props.variant === 'post') {
    return 'bg-white dark:bg-neutral-950 border-neutral-300 dark:border-neutral-600 group-hover:-translate-x-1 group-hover:-translate-y-1'
  }
  return 'bg-transparent border-transparent group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:border-neutral-300 dark:group-hover:border-neutral-600 group-hover:bg-white dark:group-hover:bg-neutral-950'
})

const backClasses = computed(() => {
  if (!props.interactive) {
    return 'border-transparent'
  }
  return 'border-neutral-300 dark:border-neutral-600 group-hover:translate-x-1 group-hover:translate-y-1'
})

const contentShift = computed(() => {
  if (!props.interactive || props.variant === 'friend') return ''
  return 'duration-300 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1'
})
</script>

<template>
  <div class="relative border border-transparent border-dashed rounded-2xl group">
    <!-- 前景层 z-20 -->
    <div
      class="absolute inset-0 z-20 w-full h-full duration-300 ease-out border border-dashed rounded-2xl pointer-events-none"
      :class="frontClasses"
    />
    <!-- 底层错位虚线框 z-10 -->
    <div
      class="absolute inset-0 z-10 w-full h-full duration-300 ease-out border border-dashed rounded-2xl pointer-events-none"
      :class="backClasses"
    />
    <!-- 内容层 z-30 -->
    <div class="relative z-30" :class="contentShift">
      <slot />
    </div>
  </div>
</template>
