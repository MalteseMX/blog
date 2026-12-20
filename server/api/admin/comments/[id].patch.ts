import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { comments, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

const schema = z.object({
  status: z.enum(['approved', 'pending', 'spam'])
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少评论 ID' })

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: '状态无效' })

  await withDb(event, async (db) => {
    await db.update(comments).set({ status: parsed.data.status }).where(eq(comments.id, id))
  })
  return { ok: true }
})
