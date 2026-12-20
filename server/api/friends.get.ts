import { asc, eq } from 'drizzle-orm'
import { friends, withDb } from '../database'

export default defineEventHandler(async (event) => {
  try {
    const items = await withDb(event, async (db) => {
      return db
        .select()
        .from(friends)
        .where(eq(friends.status, 'active'))
        .orderBy(asc(friends.sortOrder), asc(friends.id))
    })
    return { friends: items }
  } catch {
    return { friends: [] }
  }
})
