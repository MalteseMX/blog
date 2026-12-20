<script setup lang="ts">
const { data: site } = await useSiteData()

useHead(() => ({
  title: `关于 · ${site.value?.settings.siteName || 'Maltese'}`
}))
</script>

<template>
  <BlogArticleFrame title="关于" :toc="site?.settings.aboutToc || []">
    <div v-html="site?.settings.aboutContentHtml || ''" />
  </BlogArticleFrame>
</template>
