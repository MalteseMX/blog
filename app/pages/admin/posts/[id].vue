<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
const route = useRoute()
const postId = computed(() => String(route.params.id))
</script>

<template>
  <AdminPostEditorForm :post-id="postId" />
</template>
