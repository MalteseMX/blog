import { eq } from 'drizzle-orm'
import { projects, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isFinite(id)) throw createError({ statusCode: 400, statusMessage: 'ID 无效' })

  await withDb(event, (db) => db.delete(projects).where(eq(projects.id, id)))
  return { ok: true }
})
