import { and, asc, eq } from 'drizzle-orm'
import { comments, posts, withDb } from '../../../database'
import type { CommentNode } from '../../../../shared/types/blog'

export default defineEventHandler(async (event) => {
  const slug = decodeURIComponent(getRouterParam(event, 'slug') || '')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: '缺少文章标识' })
  }

  return await withDb(event, async (db) => {
    const [post] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, slug))
      .limit(1)
    if (!post) {
      throw createError({ statusCode: 404, statusMessage: '文章不存在' })
    }

    const rows = await db
      .select()
      .from(comments)
      .where(and(eq(comments.postId, post.id), eq(comments.status, 'approved')))
      .orderBy(asc(comments.createdAt))

    const map = new Map<string, CommentNode>()
    const roots: CommentNode[] = []

    for (const r of rows) {
      const node: CommentNode = {
        id: r.id,
        postId: r.postId,
        parentId: r.parentId,
        rootId: r.rootId,
        authorName: r.authorName,
        authorUrl: r.authorUrl,
        avatarHash: r.avatarHash,
        isAdmin: r.isAdmin,
        contentHtml: r.contentHtml,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        replies: []
      }
      map.set(node.id, node)
    }

    for (const node of map.values()) {
      const targetRootId = node.rootId || node.parentId
      if (targetRootId && map.has(targetRootId)) {
        map.get(targetRootId)!.replies.push(node)
      } else {
        roots.push(node)
      }
    }

    return {
      total: rows.length,
      comments: roots
    }
  })
})
