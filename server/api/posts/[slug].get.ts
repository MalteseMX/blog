import { and, eq, sql } from 'drizzle-orm'
import { posts, withDb } from '../../database'
import { hydratePosts } from '../../utils/posts'
import { getOptionalAdmin } from '../../utils/auth'
import { compilePostMarkdown } from '../../utils/markdown'

export default defineEventHandler(async (event) => {
  const slug = decodeURIComponent(getRouterParam(event, 'slug') || '')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: '缺少文章标识' })
  }

  const admin = await getOptionalAdmin(event)

  const result = await withDb(event, async (db) => {
    const condition = admin
      ? eq(posts.slug, slug)
      : and(eq(posts.slug, slug), eq(posts.status, 'published'))

    const [row] = await db.select().from(posts).where(condition).limit(1)
    if (!row) return null

    let contentHtml = row.contentHtml
    let toc = row.tocJson || []

    // 兼容旧版渲染缓存：若检测到文章含旧版单主题代码块 HTML，自动用当前双主题 Shiki 重新编译并回写
    const hasLegacyCodeBlock =
      contentHtml.includes('shiki andromeeda') ||
      (row.contentMd.includes('```') && !contentHtml.includes('data-code-block'))
    if (hasLegacyCodeBlock) {
      const recompiled = await compilePostMarkdown(row.contentMd)
      contentHtml = recompiled.html
      toc = recompiled.toc
      await db
        .update(posts)
        .set({ contentHtml, tocJson: toc })
        .where(eq(posts.id, row.id))
        .catch(() => {})
    }

    if (row.status === 'published') {
      await db
        .update(posts)
        .set({ viewsCount: sql`${posts.viewsCount} + 1` })
        .where(eq(posts.id, row.id))
        .catch(() => {})
    }

    const [hydrated] = await hydratePosts(db, [row])
    return {
      ...hydrated!,
      viewsCount: row.viewsCount + (row.status === 'published' ? 1 : 0),
      contentMd: row.contentMd,
      contentHtml,
      toc
    }
  })

  if (!result) {
    throw createError({ statusCode: 404, statusMessage: '文章不存在' })
  }

  return result
})
