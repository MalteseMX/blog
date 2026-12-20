<script setup lang="ts">
const route = useRoute()
const { data: site } = await useSiteData()
const { loggedIn } = useUserSession()

const isScrolled = ref(false)
const mobileOpen = ref(false)

const navItems = [
  { label: '首页', to: '/' },
  { label: '文章', to: '/posts' },
  { label: '项目', to: '/projects' },
  { label: '友邻', to: '/friends' },
  { label: '关于', to: '/about' }
]

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

function handleScroll() {
  isScrolled.value = window.scrollY > 16
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <!-- 占位防抖高度 -->
  <div class="relative w-full h-20 opacity-0 pointer-events-none" />

  <header
    class="top-0 left-0 z-50 w-full transition-all duration-300"
    :class="isScrolled ? 'fixed h-14' : 'absolute h-20'"
  >
    <div
      class="flex items-center justify-between h-full max-w-5xl pl-6 pr-4 mx-auto border-b border-l-0 border-r-0 select-none transition-all duration-300 lg:border-r lg:border-l lg:rounded-b-xl"
      :class="
        isScrolled
          ? 'border-neutral-300/50 bg-white/80 dark:border-neutral-600/40 dark:bg-neutral-900/60 backdrop-blur-2xl'
          : 'border-transparent'
      "
    >
      <!-- Logo -->
      <NuxtLink
        to="/"
        class="relative z-30 flex items-center space-x-2 text-base font-semibold text-black dark:text-white group"
      >
        <img
          v-if="site?.settings.logoUrl"
          :src="site.settings.logoUrl"
          :alt="site.settings.siteName"
          class="size-5 rounded object-cover"
        />
        <span
          v-else
          class="inline-flex items-center justify-center size-6 rounded-lg border border-dashed border-neutral-400 dark:border-neutral-600 text-neutral-900 dark:text-white"
        >
          <Icon name="ri:terminal-box-line" class="size-3.5" />
        </span>
        <span class="text-nowrap">{{ site?.settings.siteName || 'Maltese' }}</span>
      </NuxtLink>

      <!-- 移动端遮罩 -->
      <div
        v-if="mobileOpen"
        class="fixed inset-0 z-20 w-screen h-screen bg-white/90 dark:bg-neutral-950/90 transition-opacity duration-300 sm:hidden"
        @click="mobileOpen = false"
      />

      <!-- 导航区 -->
      <nav
        class="relative z-30 flex flex-row-reverse items-center justify-start text-sm sm:flex-row sm:justify-end text-neutral-500 dark:text-neutral-400"
      >
        <!-- 移动端汉堡/关闭 -->
        <button
          type="button"
          class="flex items-center justify-center w-8 h-8 ml-2 cursor-pointer text-neutral-700 dark:text-neutral-200 sm:hidden"
          :aria-label="mobileOpen ? '关闭菜单' : '打开菜单'"
          @click="mobileOpen = !mobileOpen"
        >
          <Icon :name="mobileOpen ? 'ri:close-line' : 'ri:menu-3-line'" class="w-6 h-6" />
        </button>

        <!-- 菜单项 -->
        <div
          class="fixed left-0 z-40 w-full px-3 transition-all duration-300 ease-out sm:static sm:w-auto sm:px-0 sm:flex sm:flex-row sm:items-center"
          :class="[
            mobileOpen ? 'flex flex-col pt-3 pb-4' : 'hidden',
            isScrolled ? 'top-[56px] sm:top-0' : 'top-[75px] sm:top-0'
          ]"
        >
          <div
            class="relative flex flex-col w-full max-sm:py-3 max-sm:bg-white max-sm:dark:bg-neutral-950 max-sm:border max-sm:border-dashed max-sm:rounded-xl max-sm:border-neutral-300 max-sm:dark:border-neutral-700 max-sm:backdrop-blur-sm sm:flex-row sm:w-auto sm:items-center"
          >
            <NuxtLink
              v-for="item in navItems"
              :key="item.to"
              :to="item.to"
              class="relative flex items-center justify-center w-full px-3 py-2 font-medium tracking-wide text-center duration-200 ease-out sm:py-0 sm:w-auto hover:text-neutral-900 dark:hover:text-white"
              :class="isActive(item.to) ? 'text-neutral-900 dark:text-white font-semibold' : ''"
            >
              {{ item.label }}
            </NuxtLink>
            <NuxtLink
              v-if="loggedIn"
              to="/admin"
              class="relative flex items-center justify-center gap-1 w-full px-3 py-2 font-medium tracking-wide text-center duration-200 ease-out sm:py-0 sm:w-auto hover:text-neutral-900 dark:hover:text-white"
            >
              <Icon name="ri:dashboard-line" class="size-4" />
              <span>后台</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 暗黑模式切换 -->
        <div class="flex items-center sm:ml-2">
          <CommonThemeToggle />
        </div>
      </nav>
    </div>
  </header>
</template>
