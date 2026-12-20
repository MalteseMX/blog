export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/admin/login' || to.path === '/setup') return

  const { loggedIn, fetch } = useUserSession()
  if (!loggedIn.value) {
    await fetch()
  }

  if (!loggedIn.value) {
    try {
      const setup = await $fetch<{ initialized: boolean }>('/api/setup')
      if (!setup.initialized) {
        return navigateTo('/setup')
      }
    } catch {
      // 数据库未就绪时回退到登录页
    }
    return navigateTo('/admin/login')
  }
})
