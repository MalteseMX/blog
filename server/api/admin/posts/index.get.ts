import { and, desc, eq, ilike, or } from 'drizzle-orm'
import { posts, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { hydratePosts } from '../../../utils/posts'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const query = getQuery(event)
  const status = typeof query.status === 'string' ? query.status : ''
  const q = typeof query.q === 'string' ? query.q.trim() : ''

  return await withDb(event, async (db) => {
    const conditions = []
    if (status === 'draft' || status === 'published' || status === 'archived') {
      conditions.push(eq(posts.status, status))
    }
    if (q) {
      const pattern = `%${q}%`
      conditions.push(
        or(ilike(posts.title, pattern), ilike(posts.slug, pattern), ilike(posts.summary, pattern))!
      )
    }

    const rows = await db
      .select()
      .from(posts)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(posts.updatedAt))

    return { posts: await hydratePosts(db, rows) }
  })
})
