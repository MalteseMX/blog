import { asc } from 'drizzle-orm'
import { projects, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const list = await withDb(event, (db) =>
    db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.id))
  )
  return { projects: list }
})
