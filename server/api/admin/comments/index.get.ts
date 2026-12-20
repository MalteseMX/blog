import { desc, eq } from 'drizzle-orm'
import { comments, posts, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const status = getQuery(event).status

  return await withDb(event, async (db) => {
    const condition =
      status === 'approved' || status === 'pending' || status === 'spam'
        ? eq(comments.status, status)
        : undefined

    const rows = await db
      .select({
        id: comments.id,
        postId: comments.postId,
        postTitle: posts.title,
        postSlug: posts.slug,
        parentId: comments.parentId,
        authorName: comments.authorName,
        authorEmail: comments.authorEmail,
        authorUrl: comments.authorUrl,
        isAdmin: comments.isAdmin,
        contentMd: comments.contentMd,
        contentHtml: comments.contentHtml,
        status: comments.status,
        createdAt: comments.createdAt
      })
      .from(comments)
      .innerJoin(posts, eq(comments.postId, posts.id))
      .where(condition)
      .orderBy(desc(comments.createdAt))
      .limit(200)

    return { comments: rows }
  })
})
