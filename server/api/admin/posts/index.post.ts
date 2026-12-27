import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { posts, postTags, tags, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { compilePostMarkdown } from '../../../utils/markdown'
import { normalizeSlug } from '../../../utils/slug'

const postSchema = z.object({
  title: z.string().trim().min(1, '请填写文章标题').max(200),
  slug: z.string().trim().max(160).optional(),
  summary: z.string().trim().max(500).optional(),
  contentMd: z.string().default(''),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  license: z.string().trim().max(200).optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  tagNames: z.array(z.string().trim().min(1).max(40)).optional().default([]),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  isPinned: z.boolean().default(false),
  publishedAt: z.string().optional().nullable()
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBody(event)
  const parsed = postSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数错误'
    })
  }

  const data = parsed.data
  const slug = normalizeSlug(data.slug || data.title)
  const compiled = await compilePostMarkdown(data.contentMd)
  const summary = data.summary || compiled.plainSummary
  const publishedAt =
    data.publishedAt && !Number.isNaN(Date.parse(data.publishedAt))
      ? new Date(data.publishedAt)
      : data.status === 'published'
        ? new Date()
        : null

  return await withDb(event, async (db) => {
    const [existing] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, slug))
      .limit(1)
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: `Slug「${slug}」已被占用，请更换` })
    }

    const [created] = await db
      .insert(posts)
      .values({
        slug,
        title: data.title,
        summary,
        contentMd: data.contentMd,
        contentHtml: compiled.html,
        tocJson: compiled.toc,
        coverUrl: data.coverUrl || null,
        license: data.license || null,
        categoryId: data.categoryId ?? null,
        authorId: admin.id,
        status: data.status,
        isPinned: data.isPinned,
        publishedAt
      })
      .returning()

    const uniqueNames = [...new Set(data.tagNames.map((t) => t.trim()).filter(Boolean))]
    for (const name of uniqueNames) {
      const tSlug = normalizeSlug(name)
      let [tagRow] = await db.select().from(tags).where(eq(tags.slug, tSlug)).limit(1)
      if (!tagRow) {
        ;[tagRow] = await db.insert(tags).values({ name, slug: tSlug }).returning()
      }
      if (tagRow) {
        await db
          .insert(postTags)
          .values({ postId: created!.id, tagId: tagRow.id })
          .onConflictDoNothing()
      }
    }

    return { post: created }
  })
})
