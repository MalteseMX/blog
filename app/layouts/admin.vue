<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { clear, user } = useUserSession()
const { data: site } = await useSiteData()

const sidebarOpen = useState('admin-sidebar-open', () => false)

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
    class="relative flex h-screen overflow-hidden bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
  >
    <!-- 移动端侧边栏遮罩 -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-black/20 dark:bg-black/50 backdrop-blur-[2px] lg:hidden"
      @click="sidebarOpen = false"
    />

    <!-- 左侧虚线极简侧边栏（桌面端永远固定不动，顶栏高度 h-14 与所有工作区顶栏像素对齐） -->
    <aside
      class="fixed lg:static top-0 left-0 z-50 flex flex-col flex-shrink-0 w-60 h-screen border-r border-dashed border-neutral-300 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl transition-transform duration-200 lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div
        class="flex items-center justify-between h-14 px-5 border-b border-dashed border-neutral-300 dark:border-neutral-800 flex-shrink-0"
      >
        <NuxtLink to="/admin" class="flex items-center gap-2 font-semibold text-sm min-w-0">
          <span
            class="inline-flex items-center justify-center size-7 rounded-lg border border-dashed border-neutral-400 dark:border-neutral-600 flex-shrink-0"
          >
            <Icon name="ri:terminal-box-line" class="size-4" />
          </span>
          <span class="truncate">{{ site?.settings.siteName || 'Maltese' }}</span>
        </NuxtLink>
        <span
          class="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-500 flex-shrink-0"
        >
          Admin
        </span>
      </div>

      <!-- 快速写作按钮 -->
      <div class="px-4 pt-4 pb-2 flex-shrink-0">
        <NuxtLink
          to="/admin/posts/new"
          class="flex items-center justify-center gap-1.5 w-full px-4 py-2 text-xs font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900"
        >
          <Icon name="ri:quill-pen-line" class="size-4" />
          <span>写新文章</span>
        </NuxtLink>
      </div>

      <!-- 导航菜单 -->
      <nav class="flex-1 overflow-y-auto thin-scrollbar px-3 py-3 space-y-1">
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
      <div
        class="p-4 border-t border-dashed border-neutral-200 dark:border-neutral-800 space-y-3 flex-shrink-0"
      >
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

    <!-- 右侧主工作区容器（由每个页面通过 AdminWorkspace 提供统一 h-14 顶栏 + 独立滚动内容区） -->
    <main class="flex-1 min-w-0 h-screen flex flex-col overflow-hidden">
      <slot />
    </main>
  </div>
</template>
