import { asc, eq } from 'drizzle-orm'
import { projects, withDb } from '../database'

export default defineEventHandler(async (event) => {
  const featuredOnly = getQuery(event).featured === 'true'
  try {
    const items = await withDb(event, async (db) => {
      if (featuredOnly) {
        return db
          .select()
          .from(projects)
          .where(eq(projects.featured, true))
          .orderBy(asc(projects.sortOrder), asc(projects.id))
          .limit(6)
      }
      return db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.id))
    })
    return { projects: items }
  } catch {
    return { projects: [] }
  }
})
