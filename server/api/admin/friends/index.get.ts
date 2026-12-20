import { asc } from 'drizzle-orm'
import { friends, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const list = await withDb(event, (db) =>
    db.select().from(friends).orderBy(asc(friends.sortOrder), asc(friends.id))
  )
  return { friends: list }
})
