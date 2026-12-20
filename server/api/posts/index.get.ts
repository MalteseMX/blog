import { and, desc, eq, ilike, inArray, or } from 'drizzle-orm'
import { categories, posts, postTags, tags, withDb } from '../../database'
import { hydratePosts } from '../../utils/posts'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  const categorySlug = typeof query.category === 'string' ? query.category.trim() : ''
  const tagSlug = typeof query.tag === 'string' ? query.tag.trim() : ''
  const limitRaw = Number(query.limit)
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : undefined

  try {
    return await withDb(event, async (db) => {
      const conditions = [eq(posts.status, 'published')]
      let activeCategory: {
        id: number
        name: string
        slug: string
        description: string | null
      } | null = null
      let activeTag: { id: number; name: string; slug: string } | null = null

      if (categorySlug) {
        const [cat] = await db
          .select()
          .from(categories)
          .where(eq(categories.slug, categorySlug))
          .limit(1)
        if (!cat) {
          return { posts: [], category: null, tag: null, total: 0 }
        }
        activeCategory = cat
        conditions.push(eq(posts.categoryId, cat.id))
      }

      if (tagSlug) {
        const [tg] = await db.select().from(tags).where(eq(tags.slug, tagSlug)).limit(1)
        if (!tg) {
          return { posts: [], category: activeCategory, tag: null, total: 0 }
        }
        activeTag = tg
        const rels = await db
          .select({ postId: postTags.postId })
          .from(postTags)
          .where(eq(postTags.tagId, tg.id))
        const ids = rels.map((r) => r.postId)
        if (!ids.length) {
          return { posts: [], category: activeCategory, tag: activeTag, total: 0 }
        }
        conditions.push(inArray(posts.id, ids))
      }

      if (q) {
        const terms = q.split(/\s+/).filter(Boolean).slice(0, 6)
        for (const term of terms) {
          const pattern = `%${term}%`
          conditions.push(
            or(
              ilike(posts.title, pattern),
              ilike(posts.summary, pattern),
              ilike(posts.contentMd, pattern)
            )!
          )
        }
      }

      const builder = db
        .select()
        .from(posts)
        .where(and(...conditions))
        .orderBy(desc(posts.isPinned), desc(posts.publishedAt), desc(posts.createdAt))

      const rows = limit ? await builder.limit(limit) : await builder
      const list = await hydratePosts(db, rows)

      return {
        posts: list,
        category: activeCategory,
        tag: activeTag,
        total: list.length
      }
    })
  } catch {
    return { posts: [], category: null, tag: null, total: 0 }
  }
})
