<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { clear, user } = useUserSession()
const { data: site } = await useSiteData()

const sidebarOpen = ref(false)
const isFullHeight = computed(() => Boolean(route.meta.fullHeight))

const menu = [
  { label: '概览', to: '/admin', icon: 'ri:dashboard-line', exact: true },
  { label: '文章', to: '/admin/posts', icon: 'ri:article-line' },
  { label: '评论', to: '/admin/comments', icon: 'ri:chat-check-line' },
  { label: '分类与标签', to: '/admin/taxonomy', icon: 'ri:price-tag-3-line' },
  { label: '项目', to: '/admin/projects', icon: 'ri:code-box-line' },
  { label: '友邻', to: '/admin/friends', icon: 'ri:links-line' },
  { label: 'R2 媒体库', to: '/admin/media', icon: 'ri:image-2-line' },
  { label: '站点设置', to: '/admin/settings', icon: 'ri:settings-3-line' }
]

function isActive(item: (typeof menu)[number]) {
  if (item.exact) return route.path === item.to
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  }
)

async function handleLogout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  router.push('/admin/login')
}
</script>

<template>
  <div
    class="relative flex bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
    :class="isFullHeight ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'"
  >
    <CommonGridBackground />

    <!-- 移动端顶栏 -->
    <div
      class="fixed top-0 inset-x-0 z-40 flex items-center justify-between h-14 px-4 border-b border-dashed border-neutral-300 dark:border-neutral-800 bg-white/85 dark:bg-neutral-950/85 backdrop-blur-xl lg:hidden"
    >
      <button
        type="button"
        class="inline-flex items-center justify-center size-9 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 cursor-pointer"
        aria-label="切换菜单"
        @click="sidebarOpen = !sidebarOpen"
      >
        <Icon :name="sidebarOpen ? 'ri:close-line' : 'ri:menu-3-line'" class="size-5" />
      </button>
      <NuxtLink to="/admin" class="font-semibold text-sm">
        {{ site?.settings.siteName || 'Blog' }} · 后台
      </NuxtLink>
      <CommonThemeToggle />
    </div>

    <!-- 移动端遮罩 -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-sm lg:hidden"
      @click="sidebarOpen = false"
    />

    <!-- 左侧虚线极简侧边栏 -->
    <aside
      class="fixed lg:sticky top-0 left-0 z-50 flex flex-col flex-shrink-0 w-60 h-screen border-r border-dashed border-neutral-300 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl transition-transform duration-200 lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div
        class="flex items-center justify-between h-16 px-5 border-b border-dashed border-neutral-200 dark:border-neutral-800"
      >
        <NuxtLink to="/admin" class="flex items-center gap-2 font-semibold text-sm">
          <span
            class="inline-flex items-center justify-center size-7 rounded-lg border border-dashed border-neutral-400 dark:border-neutral-600"
          >
            <Icon name="ri:terminal-box-line" class="size-4" />
          </span>
          <span class="truncate">{{ site?.settings.siteName || 'Maltese' }}</span>
        </NuxtLink>
        <span
          class="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500"
        >
          Admin
        </span>
      </div>

      <!-- 快速写作按钮 -->
      <div class="px-4 pt-4 pb-2">
        <NuxtLink
          to="/admin/posts/new"
          class="flex items-center justify-center gap-1.5 w-full px-4 py-2 text-xs font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900"
        >
          <Icon name="ri:quill-pen-line" class="size-4" />
          <span>写新文章</span>
        </NuxtLink>
      </div>

      <!-- 导航菜单 -->
      <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <NuxtLink
          v-for="item in menu"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl border transition-all duration-150"
          :class="
            isActive(item)
              ? 'border-dashed border-neutral-400 dark:border-neutral-600 bg-neutral-100/80 dark:bg-neutral-900 text-neutral-950 dark:text-white font-medium'
              : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
          "
        >
          <Icon :name="item.icon" class="size-4 flex-shrink-0" />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <!-- 底部操作 -->
      <div class="p-4 border-t border-dashed border-neutral-200 dark:border-neutral-800 space-y-3">
        <div
          class="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 px-1"
        >
          <span class="truncate">{{ (user as any)?.name || '管理员' }}</span>
          <CommonThemeToggle />
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            to="/"
            class="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-500 transition-colors"
          >
            <Icon name="ri:external-link-line" class="size-3.5" />
            <span>前台</span>
          </NuxtLink>
          <button
            type="button"
            class="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-red-400 hover:text-red-500 transition-colors cursor-pointer"
            @click="handleLogout"
          >
            <Icon name="ri:logout-box-r-line" class="size-3.5" />
            <span>退出</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main
      class="flex-1 min-w-0"
      :class="
        isFullHeight
          ? 'flex flex-col pt-14 lg:pt-0 lg:h-screen lg:overflow-hidden'
          : 'pt-18 lg:pt-8 pb-16 px-5 sm:px-8 lg:px-10'
      "
    >
      <div
        :class="
          isFullHeight
            ? 'w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-5 flex-1 min-h-0 flex flex-col'
            : 'max-w-5xl mx-auto'
        "
      >
        <slot />
      </div>
    </main>
  </div>
</template>
