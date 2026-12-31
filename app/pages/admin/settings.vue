<script setup lang="ts">
import type { SiteSettingsData } from '~~/shared/types/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { data } = await useAsyncData('admin-settings', () =>
  $fetch<{ settings: SiteSettingsData }>('/api/admin/settings')
)

const initialLayers = data.value?.settings.heroLayers?.length
  ? JSON.parse(JSON.stringify(data.value.settings.heroLayers))
  : data.value?.settings.heroAvatar
    ? [{ url: data.value.settings.heroAvatar, depth: -0.4, overflow: false }]
    : []

const form = reactive<SiteSettingsData>({
  siteName: data.value?.settings.siteName || 'Maltese',
  heroTitle: data.value?.settings.heroTitle || 'Maltese',
  heroSlogan: data.value?.settings.heroSlogan || '',
  heroBio: data.value?.settings.heroBio || '',
  heroAvatar: data.value?.settings.heroAvatar || '',
  heroLayers: initialLayers,
  logoUrl: data.value?.settings.logoUrl || '',
  startDate: data.value?.settings.startDate || '',
  footerCopyright: data.value?.settings.footerCopyright || '',
  defaultLicense: data.value?.settings.defaultLicense || '',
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
    const cleanedLayers = form.heroLayers
      .map((l) => ({
        url: l.url.trim(),
        depth: Number(l.depth) || 0,
        overflow: Boolean(l.overflow)
      }))
      .filter((l) => Boolean(l.url))
    form.heroLayers = cleanedLayers
    form.heroAvatar = cleanedLayers[0]?.url || ''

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
  <AdminWorkspace
    as="form"
    title="站点设置"
    description="自定义首页展示、社交链接、评论审核策略与关于页内容"
    @submit="saveSettings"
  >
    <template #actions>
      <span v-if="savedMsg" class="text-xs text-emerald-600 dark:text-emerald-400 hidden sm:inline">
        {{ savedMsg }}
      </span>
      <span v-else-if="errorMsg" class="text-xs text-red-500 hidden sm:inline">
        {{ errorMsg }}
      </span>

      <button type="submit" :disabled="saving" class="admin-btn-primary">
        <Icon
          :name="saving ? 'ri:loader-4-line' : 'ri:save-3-line'"
          class="size-3.5"
          :class="saving ? 'animate-spin' : ''"
        />
        <span>{{ saving ? '保存中...' : '保存设置' }}</span>
      </button>
    </template>

    <div class="space-y-6">
      <p v-if="savedMsg" class="text-xs text-emerald-600 dark:text-emerald-400 sm:hidden">
        {{ savedMsg }}
      </p>
      <p v-if="errorMsg" class="text-xs text-red-500 sm:hidden">{{ errorMsg }}</p>

      <div class="admin-card p-6 space-y-4">
        <h2 class="text-sm font-semibold">基础信息与首页展示</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <label class="block text-xs text-neutral-500">站点名称（导航 Logo 文案）</label>
            <input v-model="form.siteName" type="text" required class="admin-input" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs text-neutral-500">首页 H1 主标题</label>
            <input v-model="form.heroTitle" type="text" required class="admin-input" />
          </div>
          <div class="space-y-1.5 md:col-span-2">
            <label class="block text-xs text-neutral-500">一句话 Slogan</label>
            <input v-model="form.heroSlogan" type="text" class="admin-input" />
          </div>
          <div class="space-y-1.5 md:col-span-2">
            <label class="block text-xs text-neutral-500">自我介绍段落</label>
            <textarea v-model="form.heroBio" rows="3" class="admin-input" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs text-neutral-500">站点 Logo</label>
            <AdminImageUploader v-model="form.logoUrl" label="上传 Logo" aspect="square" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs text-neutral-500">建站日期（自动计算运行天数）</label>
            <input v-model="form.startDate" type="date" class="admin-input" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs text-neutral-500">页脚版权声明</label>
            <input v-model="form.footerCopyright" type="text" class="admin-input" />
          </div>
          <div class="space-y-1.5 md:col-span-2">
            <label class="block text-xs text-neutral-500">
              所有文章默认许可协议（单篇文章可单独覆盖或关闭）
            </label>
            <AdminLicenseSelector v-model="form.defaultLicense" mode="global" />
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

      <AdminHeroLayersEditor v-model="form.heroLayers" :alt="form.heroTitle" />

      <div class="admin-card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-sm font-semibold">社交图标链接</h2>
            <p class="text-xs text-neutral-500">
              使用 Remix Icon 标识，如
              ri:github-fill、ri:twitter-x-line、ri:bilibili-line、ri:telegram-2-line
            </p>
          </div>
          <button type="button" class="admin-btn-secondary" @click="addSocial">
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
              <input v-model="s.name" type="text" placeholder="名称" class="admin-input-sm" />
            </div>
            <input
              v-model="s.icon"
              type="text"
              placeholder="ri:github-fill"
              class="sm:col-span-3 admin-input-sm font-mono"
            />
            <input
              v-model="s.url"
              type="text"
              placeholder="https://..."
              class="sm:col-span-5 admin-input-sm"
            />
            <button
              type="button"
              class="sm:col-span-1 justify-self-end admin-btn-icon hover:!border-red-400 hover:!text-red-500"
              title="删除"
              @click="removeSocial(idx)"
            >
              <Icon name="ri:delete-bin-6-line" class="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <h2 class="text-sm font-semibold">「关于」页面内容</h2>
        <AdminMarkdownEditor
          v-model="form.aboutContentMd"
          placeholder="编写你的个人简介与博客说明..."
        />
      </div>
    </div>
  </AdminWorkspace>
</template>
