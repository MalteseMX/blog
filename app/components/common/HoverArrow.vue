<script setup lang="ts">
withDefaults(
  defineProps<{
    external?: boolean
  }>(),
  { external: false }
)
</script>

<template>
  <Icon
    :name="external ? 'ri:arrow-right-up-line' : 'ri:arrow-right-line'"
    class="inline-block size-4 ml-1 flex-shrink-0 opacity-0 transition-all duration-200 ease-out transform"
    :class="
      external
        ? '-translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0'
        : '-translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0'
    "
  />
</template>
