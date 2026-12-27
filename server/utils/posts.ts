import { inArray, desc, eq, and } from 'drizzle-orm'
import type { Database } from '../database'
import { categories, postTags, posts, tags } from '../database/schema'
import type { CategorySummary, PostListItem, TagSummary } from '../../shared/types/blog'

export async function hydratePosts(
  db: Database,
  rows: Array<typeof posts.$inferSelect>
): Promise<PostListItem[]> {
  if (!rows.length) return []

  const postIds = rows.map((r) => r.id)
  const categoryIds = [
    ...new Set(rows.map((r) => r.categoryId).filter((v): v is number => v !== null))
  ]

  const [catRows, ptRows] = await Promise.all([
    categoryIds.length
      ? db.select().from(categories).where(inArray(categories.id, categoryIds))
      : Promise.resolve([]),
    db
      .select({
        postId: postTags.postId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug
      })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(inArray(postTags.postId, postIds))
  ])

  const catMap = new Map<number, CategorySummary>()
  for (const c of catRows) {
    catMap.set(c.id, {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      sortOrder: c.sortOrder
    })
  }

  const tagMap = new Map<string, TagSummary[]>()
  for (const row of ptRows) {
    const list = tagMap.get(row.postId) || []
    list.push({ id: row.id, name: row.name, slug: row.slug })
    tagMap.set(row.postId, list)
  }

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    coverUrl: p.coverUrl,
    license: p.license,
    status: p.status,
    isPinned: p.isPinned,
    viewsCount: p.viewsCount,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    category: p.categoryId ? catMap.get(p.categoryId) || null : null,
    tags: tagMap.get(p.id) || []
  }))
}

export async function getPublishedPosts(db: Database, limit?: number) {
  const query = db
    .select()
    .from(posts)
    .where(eq(posts.status, 'published'))
    .orderBy(desc(posts.isPinned), desc(posts.publishedAt), desc(posts.createdAt))

  const rows = limit ? await query.limit(limit) : await query
  return hydratePosts(db, rows)
}

export async function getCategoriesWithCount(db: Database): Promise<CategorySummary[]> {
  const [allCats, pubPosts] = await Promise.all([
    db.select().from(categories).orderBy(categories.sortOrder, categories.id),
    db.select({ categoryId: posts.categoryId }).from(posts).where(eq(posts.status, 'published'))
  ])

  const counts = new Map<number, number>()
  for (const p of pubPosts) {
    if (p.categoryId !== null) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1)
    }
  }

  return allCats.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    sortOrder: c.sortOrder,
    postCount: counts.get(c.id) || 0
  }))
}

export async function getTagsWithCount(db: Database): Promise<TagSummary[]> {
  const [allTags, relations] = await Promise.all([
    db.select().from(tags).orderBy(tags.id),
    db
      .select({ tagId: postTags.tagId })
      .from(postTags)
      .innerJoin(posts, and(eq(postTags.postId, posts.id), eq(posts.status, 'published')))
  ])

  const counts = new Map<number, number>()
  for (const r of relations) {
    counts.set(r.tagId, (counts.get(r.tagId) || 0) + 1)
  }

  return allTags
    .map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      postCount: counts.get(t.id) || 0
    }))
    .sort((a, b) => (b.postCount || 0) - (a.postCount || 0))
}
