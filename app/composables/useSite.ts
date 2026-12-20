import type { CategorySummary, SiteSettingsData, TagSummary } from '~~/shared/types/blog'

export interface SitePayload {
  initialized: boolean
  settings: SiteSettingsData
  categories: CategorySummary[]
  tags: TagSummary[]
}

export function useSiteData() {
  return useAsyncData<SitePayload>('site-meta', () => $fetch<SitePayload>('/api/site'))
}

export function formatChineseDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function calcRunningDays(startDate: string | undefined): number {
  if (!startDate) return 1
  const start = new Date(startDate).getTime()
  if (Number.isNaN(start)) return 1
  const diff = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24))
  return Math.max(1, diff)
}
