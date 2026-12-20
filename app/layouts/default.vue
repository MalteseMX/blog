<template>
  <div class="relative min-h-screen flex flex-col overflow-x-clip">
    <CommonGridBackground />
    <CommonSiteHeader />
    <main class="flex-1 min-w-0">
      <slot />
    </main>
    <CommonSiteFooter />
  </div>
</template>
