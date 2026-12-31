import { eq } from 'drizzle-orm'
import type { Database } from '../database'
import { siteSettings } from '../database/schema'
import type { SiteSettingsData } from '../../shared/types/blog'

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  siteName: 'Maltese',
  heroTitle: 'Maltese',
  heroSlogan: '写代码是热爱，写到世界充满爱！',
  heroBio: '记录技术折腾、独立开发与生活碎片。',
  heroAvatar: '',
  heroLayers: [],
  logoUrl: '',
  startDate: new Date().toISOString().slice(0, 10),
  footerCopyright: `© ${new Date().getFullYear()} Maltese · maltese.app`,
  defaultLicense: '',
  aboutContentMd:
    '## 关于我\n\n欢迎来到我的个人博客，你可以在后台的 **站点设置** 中随时编辑这里的内容。',
  aboutContentHtml:
    '<h2 id="关于我">关于我</h2><p>欢迎来到我的个人博客，你可以在后台的 <strong>站点设置</strong> 中随时编辑这里的内容。</p>',
  aboutToc: [{ id: '关于我', text: '关于我', depth: 2 }],
  commentRequireApproval: false,
  socials: [
    { name: 'RSS', icon: 'ri:rss-line', url: '/feed.xml' },
    { name: 'GitHub', icon: 'ri:github-fill', url: 'https://github.com' },
    { name: 'X', icon: 'ri:twitter-x-line', url: 'https://x.com' },
    { name: 'Email', icon: 'ri:mail-line', url: 'mailto:hi@maltese.app' }
  ]
}

const SETTINGS_KEY = 'site_config'

export async function getSiteSettings(db: Database): Promise<SiteSettingsData> {
  try {
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, SETTINGS_KEY))
      .limit(1)

    if (!rows[0]) return { ...DEFAULT_SITE_SETTINGS }
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...(rows[0].value as Partial<SiteSettingsData>)
    }
  } catch {
    return { ...DEFAULT_SITE_SETTINGS }
  }
}

export async function saveSiteSettings(
  db: Database,
  partial: Partial<SiteSettingsData>
): Promise<SiteSettingsData> {
  const current = await getSiteSettings(db)
  const merged: SiteSettingsData = { ...current, ...partial }
  await db
    .insert(siteSettings)
    .values({
      key: SETTINGS_KEY,
      value: merged,
      updatedAt: new Date()
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value: merged,
        updatedAt: new Date()
      }
    })
  return merged
}
