import { eq } from 'drizzle-orm'
import { posts, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { hydratePosts } from '../../../utils/posts'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少文章 ID' })

  const post = await withDb(event, async (db) => {
    const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
    if (!row) return null
    const [hydrated] = await hydratePosts(db, [row])
    return {
      ...hydrated!,
      categoryId: row.categoryId,
      contentMd: row.contentMd,
      contentHtml: row.contentHtml,
      toc: row.tocJson || []
    }
  })

  if (!post) throw createError({ statusCode: 404, statusMessage: '文章不存在' })
  return { post }
})
