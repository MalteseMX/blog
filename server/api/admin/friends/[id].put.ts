import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { friends, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

const schema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(240).default(''),
  url: z.string().trim().url(),
  avatarUrl: z.string().trim().max(500).optional().nullable(),
  status: z.enum(['active', 'hidden']).default('active'),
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
      .update(friends)
      .set({
        name: parsed.data.name,
        description: parsed.data.description,
        url: parsed.data.url,
        avatarUrl: parsed.data.avatarUrl || null,
        status: parsed.data.status,
        sortOrder: parsed.data.sortOrder
      })
      .where(eq(friends.id, id))
      .returning()
  )
  return { friend: updated }
})
