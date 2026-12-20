import { withDb } from '../../database'
import { requireAdmin } from '../../utils/auth'
import { getCategoriesWithCount, getTagsWithCount } from '../../utils/posts'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  return await withDb(event, async (db) => {
    const [categories, tags] = await Promise.all([getCategoriesWithCount(db), getTagsWithCount(db)])
    return { categories, tags }
  })
})
