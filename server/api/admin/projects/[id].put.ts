import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { projects, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

const schema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).default(''),
  url: z.string().trim().url(),
  coverUrl: z.string().trim().max(500).optional().nullable(),
  featured: z.boolean().default(true),
  sortOrder: z.number().int().default(0)
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isFinite(id)) throw createError({ statusCode: 400, statusMessage: 'ID 无效' })

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数错误'
    })
  }

  const [updated] = await withDb(event, (db) =>
    db
      .update(projects)
      .set({
        title: parsed.data.title,
        description: parsed.data.description,
        url: parsed.data.url,
        coverUrl: parsed.data.coverUrl || null,
        featured: parsed.data.featured,
        sortOrder: parsed.data.sortOrder
      })
      .where(eq(projects.id, id))
      .returning()
  )
  return { project: updated }
})
