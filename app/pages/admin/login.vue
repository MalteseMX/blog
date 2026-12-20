<script setup lang="ts">
definePageMeta({ layout: false })

const router = useRouter()
const { fetch: refreshSession, loggedIn } = useUserSession()

if (loggedIn.value) {
  await navigateTo('/admin')
}

const form = reactive({
  email: '',
  password: ''
})
const submitting = ref(false)
const errorMsg = ref('')

async function onSubmit() {
  errorMsg.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: form })
    await refreshSession()
    router.push('/admin')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '登录失败'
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

    <div class="w-full max-w-sm">
      <div class="flex items-center justify-between mb-6">
        <NuxtLink to="/" class="inline-flex items-center gap-2 font-semibold text-base">
          <span
            class="inline-flex items-center justify-center size-7 rounded-lg border border-dashed border-neutral-400 dark:border-neutral-600"
          >
            <Icon name="ri:terminal-box-line" class="size-4" />
          </span>
          <span>管理后台登录</span>
        </NuxtLink>
        <CommonThemeToggle />
      </div>

      <CommonDashedCard variant="post" :interactive="false" class="p-6 sm:p-8">
        <form class="space-y-4" @submit.prevent="onSubmit">
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >管理员邮箱</label
            >
            <input
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              placeholder="hi@maltese.app"
              class="w-full px-3.5 py-2.5 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none focus:border-neutral-600"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >密码</label
            >
            <input
              v-model="form.password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="输入登录密码"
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
              :name="submitting ? 'ri:loader-4-line' : 'ri:login-circle-line'"
              class="size-4"
              :class="submitting ? 'animate-spin' : ''"
            />
            <span>{{ submitting ? '登录中...' : '登录后台' }}</span>
          </button>
        </form>
      </CommonDashedCard>

      <div class="mt-5 text-center">
        <NuxtLink
          to="/"
          class="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:underline decoration-dashed underline-offset-4"
        >
          ← 返回博客首页
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
