import { withDb } from '../database'
import { getCategoriesWithCount, getPublishedPosts, getTagsWithCount } from '../utils/posts'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const reqUrl = getRequestURL(event)
  const baseUrl = (config.public.siteUrl || `${reqUrl.protocol}//${reqUrl.host}`).replace(
    /\/+$/,
    ''
  )

  const { list, cats, tagList } = await withDb(event, async (db) => {
    const [l, c, t] = await Promise.all([
      getPublishedPosts(db),
      getCategoriesWithCount(db),
      getTagsWithCount(db)
    ])
    return { list: l, cats: c, tagList: t }
  })

  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${baseUrl}/`, priority: '1.0' },
    { loc: `${baseUrl}/posts`, priority: '0.9' },
    { loc: `${baseUrl}/projects`, priority: '0.8' },
    { loc: `${baseUrl}/friends`, priority: '0.7' },
    { loc: `${baseUrl}/about`, priority: '0.8' }
  ]

  for (const p of list) {
    urls.push({
      loc: `${baseUrl}/${encodeURIComponent(p.slug)}`,
      lastmod: (p.updatedAt || p.publishedAt || p.createdAt).slice(0, 10),
      priority: '0.8'
    })
  }
  for (const c of cats) {
    urls.push({ loc: `${baseUrl}/category/${encodeURIComponent(c.slug)}`, priority: '0.6' })
  }
  for (const t of tagList) {
    urls.push({ loc: `${baseUrl}/tag/${encodeURIComponent(t.slug)}`, priority: '0.5' })
  }

  const body = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=600')
  return xml
})
