import { eq } from 'drizzle-orm'
import { media, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { deleteMediaObject } from '../../../utils/r2'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少媒体 ID' })

  const removed = await withDb(event, async (db) => {
    const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1)
    if (!row) return null
    await db.delete(media).where(eq(media.id, id))
    return row
  })

  if (removed) {
    await deleteMediaObject(event, removed.r2Key)
  }

  return { ok: true }
})
