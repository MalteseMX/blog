import { eq } from 'drizzle-orm'
import { posts, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少文章 ID' })

  await withDb(event, async (db) => {
    await db.delete(posts).where(eq(posts.id, id))
  })
  return { ok: true }
})
