import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

const require = createRequire(import.meta.url)
const vditorDist = join(dirname(require.resolve('vditor/package.json')), 'dist')
const vditorPublicAssets = [
  { dir: join(vditorDist, 'css'), baseURL: '/_vditor/dist/css', maxAge: 60 * 60 * 24 * 30 },
  { dir: join(vditorDist, 'images'), baseURL: '/_vditor/dist/images', maxAge: 60 * 60 * 24 * 30 },
  {
    dir: join(vditorDist, 'js', 'lute'),
    baseURL: '/_vditor/dist/js/lute',
    maxAge: 60 * 60 * 24 * 30
  },
  {
    dir: join(vditorDist, 'js', 'i18n'),
    baseURL: '/_vditor/dist/js/i18n',
    maxAge: 60 * 60 * 24 * 30
  },
  {
    dir: join(vditorDist, 'js', 'icons'),
    baseURL: '/_vditor/dist/js/icons',
    maxAge: 60 * 60 * 24 * 30
  },
  {
    dir: join(vditorDist, 'js', 'highlight.js'),
    baseURL: '/_vditor/dist/js/highlight.js',
    maxAge: 60 * 60 * 24 * 30
  }
]

const nitroPreset = process.env.NITRO_PRESET || 'cloudflare_module'
const isCloudflarePreset = nitroPreset.startsWith('cloudflare')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxt/eslint', '@nuxt/icon', '@nuxtjs/color-mode', 'nuxt-auth-utils'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()]
  },

  icon: {
    mode: 'svg',
    serverBundle: {
      collections: ['ri']
    }
  },

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light',
    storageKey: 'blog_color_mode'
  },

  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    r2PublicUrl: process.env.NUXT_R2_PUBLIC_URL || '',
    s3Endpoint: process.env.S3_ENDPOINT || '',
    s3Region: process.env.S3_REGION || 'us-east-1',
    s3Bucket: process.env.S3_BUCKET || 'blog-media',
    s3AccessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    turnstileSecretKey: process.env.NUXT_TURNSTILE_SECRET_KEY || '',
    commentSalt: process.env.NUXT_COMMENT_SALT || 'blog-comment-ip-salt',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || '',
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || ''
    }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'RSS Feed', href: '/feed.xml' }
      ]
    }
  },

  nitro: {
    preset: nitroPreset,
    publicAssets: vditorPublicAssets,
    ...(isCloudflarePreset
      ? {
          cloudflare: {
            deployConfig: false,
            nodeCompat: true
          }
        }
      : {})
  }
})
