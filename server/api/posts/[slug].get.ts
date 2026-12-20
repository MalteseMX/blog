import { and, eq, sql } from 'drizzle-orm'
import { posts, withDb } from '../../database'
import { hydratePosts } from '../../utils/posts'
import { getOptionalAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const slug = decodeURIComponent(getRouterParam(event, 'slug') || '')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: '缺少文章标识' })
  }

  const admin = await getOptionalAdmin(event)

  const result = await withDb(event, async (db) => {
    const condition = admin
      ? eq(posts.slug, slug)
      : and(eq(posts.slug, slug), eq(posts.status, 'published'))

    const [row] = await db.select().from(posts).where(condition).limit(1)
    if (!row) return null

    if (row.status === 'published') {
      await db
        .update(posts)
        .set({ viewsCount: sql`${posts.viewsCount} + 1` })
        .where(eq(posts.id, row.id))
        .catch(() => {})
    }

    const [hydrated] = await hydratePosts(db, [row])
    return {
      ...hydrated!,
      viewsCount: row.viewsCount + (row.status === 'published' ? 1 : 0),
      contentMd: row.contentMd,
      contentHtml: row.contentHtml,
      toc: row.tocJson || []
    }
  })

  if (!result) {
    throw createError({ statusCode: 404, statusMessage: '文章不存在' })
  }

  return result
})
