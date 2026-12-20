<script setup lang="ts">
import type { SiteSettingsData } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data } = await useAsyncData('admin-settings', () =>
  $fetch<{ settings: SiteSettingsData }>('/api/admin/settings')
)

const form = reactive<SiteSettingsData>({
  siteName: data.value?.settings.siteName || 'Maltese',
  heroTitle: data.value?.settings.heroTitle || 'Maltese',
  heroSlogan: data.value?.settings.heroSlogan || '',
  heroBio: data.value?.settings.heroBio || '',
  heroAvatar: data.value?.settings.heroAvatar || '',
  logoUrl: data.value?.settings.logoUrl || '',
  startDate: data.value?.settings.startDate || '',
  footerCopyright: data.value?.settings.footerCopyright || '',
  aboutContentMd: data.value?.settings.aboutContentMd || '',
  aboutContentHtml: data.value?.settings.aboutContentHtml || '',
  aboutToc: data.value?.settings.aboutToc || [],
  commentRequireApproval: Boolean(data.value?.settings.commentRequireApproval),
  socials: JSON.parse(JSON.stringify(data.value?.settings.socials || []))
})

const saving = ref(false)
const savedMsg = ref('')
const errorMsg = ref('')

function addSocial() {
  form.socials.push({ name: 'GitHub', icon: 'ri:github-fill', url: 'https://github.com/' })
}

function removeSocial(idx: number) {
  form.socials.splice(idx, 1)
}

async function saveSettings() {
  saving.value = true
  savedMsg.value = ''
  errorMsg.value = ''
  try {
    await $fetch('/api/admin/settings', { method: 'PUT', body: form })
    await refreshNuxtData('site-meta')
    savedMsg.value = '站点设置已保存并立即生效'
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || '保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="space-y-8" @submit.prevent="saveSettings">
    <div
      class="sticky top-14 lg:top-0 z-30 -mx-5 sm:-mx-8 lg:-mx-10 px-5 sm:px-8 lg:px-10 py-4 bg-white/85 dark:bg-neutral-950/85 backdrop-blur-xl border-b border-dashed border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3"
    >
      <div>
        <h1 class="text-2xl font-bold tracking-tight">站点设置</h1>
        <p class="mt-1 text-sm text-neutral-500">
          自定义首页 Hero、社交图标（Remix Icon）、评论审核策略与关于页内容
        </p>
      </div>

      <button
        type="submit"
        :disabled="saving"
        class="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold duration-300 ease-out border rounded-full bg-neutral-900 dark:bg-white dark:text-neutral-900 text-neutral-100 border-neutral-900 dark:border-white hover:bg-white dark:hover:bg-black dark:hover:text-white hover:text-neutral-900 cursor-pointer disabled:opacity-50"
      >
        <Icon
          :name="saving ? 'ri:loader-4-line' : 'ri:save-3-line'"
          class="size-4"
          :class="saving ? 'animate-spin' : ''"
        />
        <span>{{ saving ? '保存中...' : '保存设置' }}</span>
      </button>
    </div>

    <p v-if="savedMsg" class="text-xs text-emerald-600 dark:text-emerald-400">{{ savedMsg }}</p>
    <p v-if="errorMsg" class="text-xs text-red-500">{{ errorMsg }}</p>

    <!-- 基础与 Hero -->
    <div
      class="p-6 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 space-y-4"
    >
      <h2 class="text-sm font-semibold">基础信息 & 首页 Hero</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">站点名称（导航 Logo 文案）</label>
          <input
            v-model="form.siteName"
            type="text"
            required
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">首页 H1 主标题</label>
          <input
            v-model="form.heroTitle"
            type="text"
            required
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
        <div class="space-y-1.5 md:col-span-2">
          <label class="block text-xs text-neutral-500">一句话 Slogan</label>
          <input
            v-model="form.heroSlogan"
            type="text"
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
        <div class="space-y-1.5 md:col-span-2">
          <label class="block text-xs text-neutral-500">自我介绍段落</label>
          <textarea
            v-model="form.heroBio"
            rows="3"
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">首页右侧方形头像（R2）</label>
          <AdminImageUploader v-model="form.heroAvatar" label="上传头像" aspect="square" />
        </div>
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">站点小图标 Logo（R2）</label>
          <AdminImageUploader v-model="form.logoUrl" label="上传 Logo" aspect="square" />
        </div>
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">建站日期（自动计算运行天数）</label>
          <input
            v-model="form.startDate"
            type="date"
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
        <div class="space-y-1.5">
          <label class="block text-xs text-neutral-500">页脚版权声明</label>
          <input
            v-model="form.footerCopyright"
            type="text"
            class="w-full px-3.5 py-2 text-sm rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
        </div>
      </div>

      <label
        class="flex items-center justify-between pt-3 border-t border-dashed border-neutral-200 dark:border-neutral-800 text-sm cursor-pointer"
      >
        <div>
          <p class="font-medium">新评论先审后发</p>
          <p class="text-xs text-neutral-500">
            开启后，访客评论需在后台「评论管理」审核通过才会在前台显示
          </p>
        </div>
        <input
          v-model="form.commentRequireApproval"
          type="checkbox"
          class="accent-neutral-900 dark:accent-white size-4"
        />
      </label>
    </div>

    <!-- 社交链接（Remix Icon） -->
    <div
      class="p-6 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/85 dark:bg-neutral-950/85 space-y-4"
    >
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-sm font-semibold">社交图标链接</h2>
          <p class="text-xs text-neutral-500">
            使用 Remix Icon 标识，如
            ri:github-fill、ri:twitter-x-line、ri:bilibili-line、ri:telegram-2-line
          </p>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-full border border-dashed border-neutral-400 hover:border-neutral-900 dark:hover:border-white cursor-pointer"
          @click="addSocial"
        >
          <Icon name="ri:add-line" class="size-3.5" />添加
        </button>
      </div>

      <div class="space-y-2.5">
        <div
          v-for="(s, idx) in form.socials"
          :key="idx"
          class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
        >
          <div class="sm:col-span-3 flex items-center gap-2">
            <Icon :name="s.icon || 'ri:link'" class="size-4 flex-shrink-0 text-neutral-500" />
            <input
              v-model="s.name"
              type="text"
              placeholder="名称"
              class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
            />
          </div>
          <input
            v-model="s.icon"
            type="text"
            placeholder="ri:github-fill"
            class="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none font-mono"
          />
          <input
            v-model="s.url"
            type="text"
            placeholder="https://..."
            class="sm:col-span-5 px-2.5 py-1.5 text-xs rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-transparent outline-none"
          />
          <button
            type="button"
            class="sm:col-span-1 justify-self-end p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
            @click="removeSocial(idx)"
          >
            <Icon name="ri:delete-bin-6-line" class="size-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- 关于页可视化编辑器 -->
    <div class="space-y-2">
      <h2 class="text-sm font-semibold">「关于」页面内容（支持可视化与源码编辑）</h2>
      <AdminMarkdownEditor
        v-model="form.aboutContentMd"
        placeholder="编写你的个人简介与博客说明..."
      />
    </div>
  </form>
</template>
