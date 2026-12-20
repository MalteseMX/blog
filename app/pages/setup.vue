<script setup lang="ts">
definePageMeta({ layout: false })

const router = useRouter()
const { fetch: refreshSession } = useUserSession()
const { data: status } = await useAsyncData('setup-status', () =>
  $fetch<{ initialized: boolean; dbError?: string }>('/api/setup')
)

if (status.value?.initialized) {
  await navigateTo('/admin/login')
}

const form = reactive({
  siteName: 'Maltese',
  name: '',
  email: '',
  password: '',
  heroSlogan: '写代码是热爱，写到世界充满爱！',
  heroBio: '记录技术折腾、独立开发与生活碎片。'
})

const submitting = ref(false)
const errorMsg = ref('')

async function onSubmit() {
  errorMsg.value = ''
  submitting.value = true
  try {
    await $fetch('/api/setup', { method: 'POST', body: form })
    await refreshSession()
    await refreshNuxtData('site-meta')
    router.push('/admin')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || '初始化失败'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div
    class="relative min-h-screen flex items-center justify-center px-6 py-12 bg-white dark:bg-neutral-950"
  >
    <CommonGridBackground />

    <div class="w-full max-w-md">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 font-semibold text-base">
          <span
            class="inline-flex items-center justify-center size-7 rounded-lg border border-dashed border-neutral-400 dark:border-neutral-600"
          >
            <Icon name="ri:terminal-box-line" class="size-4" />
          </span>
          <span>初始化你的博客</span>
        </div>
        <CommonThemeToggle />
      </div>

      <CommonDashedCard variant="post" :interactive="false" class="p-6 sm:p-8">
        <div
          v-if="status?.dbError"
          class="p-4 mb-5 rounded-xl border border-dashed border-red-400 text-xs text-red-500 space-y-1"
        >
          <p class="font-semibold">数据库连接失败</p>
          <p>{{ status.dbError }}</p>
          <p class="text-neutral-500">
            请先配置 DATABASE_URL 环境变量并执行 pnpm db:push 初始化表结构。
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="onSubmit">
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >站点名称 *</label
            >
            <input
              v-model="form.siteName"
              type="text"
              required
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >博主昵称 *</label
            >
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="例如：Maltese"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >管理员邮箱 *</label
            >
            <input
              v-model="form.email"
              type="email"
              required
              placeholder="hi@maltese.app"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >管理员密码（至少 6 位）*</label
            >
            <input
              v-model="form.password"
              type="password"
              required
              minlength="6"
              placeholder="设置后台登录密码"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >一句话 Slogan</label
            >
            <input
              v-model="form.heroSlogan"
              type="text"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>

          <button
            type="submit"
            :disabled="submitting"
            class="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900 cursor-pointer disabled:opacity-50"
          >
            <Icon
              :name="submitting ? 'ri:loader-4-line' : 'ri:rocket-2-line'"
              class="size-4"
              :class="submitting ? 'animate-spin' : ''"
            />
            <span>{{ submitting ? '初始化中...' : '完成初始化并进入后台' }}</span>
          </button>
        </form>
      </CommonDashedCard>
    </div>
  </div>
</template>
