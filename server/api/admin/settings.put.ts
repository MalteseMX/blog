import { z } from 'zod'
import { withDb } from '../../database'
import { requireAdmin } from '../../utils/auth'
import { compilePostMarkdown } from '../../utils/markdown'
import { saveSiteSettings } from '../../utils/settings'

const settingsSchema = z.object({
  siteName: z.string().trim().min(1).max(60),
  heroTitle: z.string().trim().min(1).max(80),
  heroSlogan: z.string().trim().max(200),
  heroBio: z.string().trim().max(1000),
  heroAvatar: z.string().trim().max(500).default(''),
  heroLayers: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(500),
        depth: z.number().min(-3).max(4).default(1),
        overflow: z.boolean().optional().default(false)
      })
    )
    .max(10)
    .default([]),
  logoUrl: z.string().trim().max(500).default(''),
  startDate: z.string().trim().max(30),
  footerCopyright: z.string().trim().max(200),
  defaultLicense: z.string().trim().max(200).default(''),
  aboutContentMd: z.string().default(''),
  commentRequireApproval: z.boolean().default(false),
  socials: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        icon: z.string().trim().min(1).max(60),
        url: z.string().trim().min(1).max(300)
      })
    )
    .default([])
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const parsed = settingsSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数错误'
    })
  }

  const compiledAbout = await compilePostMarkdown(parsed.data.aboutContentMd)
  const saved = await withDb(event, (db) =>
    saveSiteSettings(db, {
      ...parsed.data,
      aboutContentHtml: compiledAbout.html,
      aboutToc: compiledAbout.toc
    })
  )

  return { settings: saved }
})
