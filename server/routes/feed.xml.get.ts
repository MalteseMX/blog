import { withDb } from '../database'
import { getPublishedPosts } from '../utils/posts'
import { getSiteSettings } from '../utils/settings'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const reqUrl = getRequestURL(event)
  const baseUrl = (config.public.siteUrl || `${reqUrl.protocol}//${reqUrl.host}`).replace(
    /\/+$/,
    ''
  )

  const { settings, list } = await withDb(event, async (db) => {
    const [s, l] = await Promise.all([getSiteSettings(db), getPublishedPosts(db, 30)])
    return { settings: s, list: l }
  })

  const itemsXml = list
    .map((p) => {
      const link = `${baseUrl}/${encodeURIComponent(p.slug)}`
      const pubDate = new Date(p.publishedAt || p.createdAt).toUTCString()
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(p.summary)}</description>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.siteName)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(settings.heroSlogan)}</description>
    <language>zh-CN</language>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=600')
  return xml
})
