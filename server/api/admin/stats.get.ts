import { count, desc, eq, sql } from 'drizzle-orm'
import { comments, friends, media, posts, projects, withDb } from '../../database'
import { requireAdmin } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  return await withDb(event, async (db) => {
    const [
      [postStats],
      [draftStats],
      [pendingComments],
      [totalComments],
      [mediaStats],
      [projectStats],
      [friendStats],
      recentDrafts,
      recentPendingComments
    ] = await Promise.all([
      db
        .select({
          total: count(),
          views: sql<number>`coalesce(sum(${posts.viewsCount}), 0)`
        })
        .from(posts),
      db.select({ total: count() }).from(posts).where(eq(posts.status, 'draft')),
      db.select({ total: count() }).from(comments).where(eq(comments.status, 'pending')),
      db.select({ total: count() }).from(comments),
      db.select({ total: count() }).from(media),
      db.select({ total: count() }).from(projects),
      db.select({ total: count() }).from(friends),
      db
        .select({
          id: posts.id,
          title: posts.title,
          slug: posts.slug,
          updatedAt: posts.updatedAt
        })
        .from(posts)
        .where(eq(posts.status, 'draft'))
        .orderBy(desc(posts.updatedAt))
        .limit(5),
      db
        .select({
          id: comments.id,
          authorName: comments.authorName,
          contentMd: comments.contentMd,
          createdAt: comments.createdAt,
          postTitle: posts.title,
          postSlug: posts.slug
        })
        .from(comments)
        .innerJoin(posts, eq(comments.postId, posts.id))
        .where(eq(comments.status, 'pending'))
        .orderBy(desc(comments.createdAt))
        .limit(5)
    ])

    return {
      counts: {
        posts: Number(postStats?.total || 0),
        drafts: Number(draftStats?.total || 0),
        views: Number(postStats?.views || 0),
        comments: Number(totalComments?.total || 0),
        pendingComments: Number(pendingComments?.total || 0),
        media: Number(mediaStats?.total || 0),
        projects: Number(projectStats?.total || 0),
        friends: Number(friendStats?.total || 0)
      },
      recentDrafts,
      recentPendingComments
    }
  })
})
