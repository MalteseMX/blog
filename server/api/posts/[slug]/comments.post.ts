import { and, desc, eq, gte } from 'drizzle-orm'
import { z } from 'zod'
import { comments, posts, withDb } from '../../../database'
import { getOptionalAdmin, sha256Hex } from '../../../utils/auth'
import { renderCommentMarkdown } from '../../../utils/markdown'
import { getSiteSettings } from '../../../utils/settings'
import { getClientIp } from '../../../utils/slug'

const createCommentSchema = z.object({
  authorName: z.string().trim().min(1, '请填写昵称').max(40),
  authorEmail: z.string().trim().email('请填写有效邮箱').max(100),
  authorUrl: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => {
      if (!v) return null
      if (/^https?:\/\//i.test(v)) return v
      return `https://${v}`
    }),
  contentMd: z
    .string()
    .trim()
    .min(2, '评论内容至少 2 个字符')
    .max(3000, '评论内容不能超过 3000 字'),
  parentId: z.string().uuid().optional().nullable(),
  websiteHp: z.string().optional(),
  turnstileToken: z.string().optional()
})

export default defineEventHandler(async (event) => {
  const slug = decodeURIComponent(getRouterParam(event, 'slug') || '')
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: '缺少文章标识' })
  }

  const body = await readBody(event)
  const parsed = createCommentSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '评论内容校验失败'
    })
  }

  const data = parsed.data

  // 蜜罐拦截：静默返回成功防止机器人重试
  if (data.websiteHp && data.websiteHp.trim().length > 0) {
    return { status: 'pending', message: '评论已提交' }
  }

  const admin = await getOptionalAdmin(event)
  const config = useRuntimeConfig(event)
  const ip = getClientIp(event)

  // 可选 Cloudflare Turnstile 验证（未登录访客且配置了密钥时启用）
  if (!admin && config.turnstileSecretKey) {
    if (!data.turnstileToken) {
      throw createError({ statusCode: 400, statusMessage: '请先完成人机验证' })
    }
    const verifyRes = await $fetch<{ success: boolean }>(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: {
          secret: config.turnstileSecretKey,
          response: data.turnstileToken,
          remoteip: ip
        }
      }
    ).catch(() => ({ success: false }))

    if (!verifyRes.success) {
      throw createError({ statusCode: 400, statusMessage: '人机验证失败，请刷新重试' })
    }
  }

  const ipHash = await sha256Hex(`${ip}:${config.commentSalt}`)
  const emailNormalized = (admin?.email || data.authorEmail).trim().toLowerCase()
  const avatarHash = await sha256Hex(emailNormalized)
  const contentHtml = await renderCommentMarkdown(data.contentMd)
  const ua = getHeader(event, 'user-agent')?.slice(0, 240) || null

  return await withDb(event, async (db) => {
    const [post] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
      .limit(1)

    if (!post) {
      throw createError({ statusCode: 404, statusMessage: '文章不存在' })
    }

    // 非管理员 30 秒频控
    if (!admin) {
      const thirtySecondsAgo = new Date(Date.now() - 30_000)
      const [recent] = await db
        .select({ id: comments.id })
        .from(comments)
        .where(and(eq(comments.ipHash, ipHash), gte(comments.createdAt, thirtySecondsAgo)))
        .orderBy(desc(comments.createdAt))
        .limit(1)

      if (recent) {
        throw createError({ statusCode: 429, statusMessage: '评论太频繁了，请 30 秒后再试' })
      }
    }

    let rootId: string | null = null
    if (data.parentId) {
      const [parent] = await db
        .select({ id: comments.id, rootId: comments.rootId })
        .from(comments)
        .where(and(eq(comments.id, data.parentId), eq(comments.postId, post.id)))
        .limit(1)

      if (parent) {
        rootId = parent.rootId || parent.id
      }
    }

    const settings = await getSiteSettings(db)
    const status: 'approved' | 'pending' = admin
      ? 'approved'
      : settings.commentRequireApproval
        ? 'pending'
        : 'approved'

    const [created] = await db
      .insert(comments)
      .values({
        postId: post.id,
        parentId: data.parentId || null,
        rootId,
        authorName: admin ? admin.name : data.authorName,
        authorEmail: emailNormalized,
        authorUrl: data.authorUrl,
        avatarHash,
        isAdmin: Boolean(admin),
        contentMd: data.contentMd,
        contentHtml,
        status,
        ipHash,
        userAgent: ua
      })
      .returning()

    return {
      status,
      comment: {
        id: created!.id,
        postId: created!.postId,
        parentId: created!.parentId,
        rootId: created!.rootId,
        authorName: created!.authorName,
        authorUrl: created!.authorUrl,
        avatarHash: created!.avatarHash,
        isAdmin: created!.isAdmin,
        contentHtml: created!.contentHtml,
        status: created!.status,
        createdAt: created!.createdAt.toISOString(),
        replies: []
      }
    }
  })
})
