import { withDb } from '../../database'
import { requireAdmin } from '../../utils/auth'
import { getSiteSettings } from '../../utils/settings'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const settings = await withDb(event, (db) => getSiteSettings(db))
  return { settings }
})
