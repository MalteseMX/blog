import { eq } from 'drizzle-orm'
import { comments, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少评论 ID' })

  await withDb(event, async (db) => {
    await db.delete(comments).where(eq(comments.id, id))
  })
  return { ok: true }
})
