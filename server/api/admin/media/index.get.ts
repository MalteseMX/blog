import { desc } from 'drizzle-orm'
import { media, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const items = await withDb(event, (db) =>
    db.select().from(media).orderBy(desc(media.createdAt)).limit(200)
  )
  return { media: items }
})
