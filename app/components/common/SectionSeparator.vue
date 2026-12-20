<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="relative my-20">
    <div class="relative w-full pl-5 overflow-x-hidden md:pl-0">
      <div
        class="absolute w-full h-px bg-gradient-to-r from-transparent to-white md:from-white dark:from-transparent dark:to-neutral-950 md:dark:from-neutral-950 md:via-transparent md:dark:via-transparent md:to-white md:dark:to-neutral-950"
      />
      <div class="w-full h-px border-t border-dashed border-neutral-300 dark:border-neutral-600" />
    </div>
    <div
      class="absolute flex items-center justify-center w-auto h-auto px-3 py-1.5 uppercase tracking-widest space-x-1.5 text-xs md:-translate-x-1/2 -translate-y-1/2 border rounded-full bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 left-0 md:ml-0 ml-5 md:left-1/2 border-neutral-200/80 dark:border-neutral-800 shadow-sm"
    >
      <p class="leading-none">{{ title }}</p>
      <div
        class="flex items-center justify-center w-5 h-5 translate-x-0.5 border rounded-full border-neutral-200/80 dark:border-neutral-800"
      >
        <Icon name="ri:arrow-down-line" class="w-3 h-3" />
      </div>
    </div>
  </div>
</template>
