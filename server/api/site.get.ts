import { count } from 'drizzle-orm'
import { users, withDb } from '../database'
import { getCategoriesWithCount, getTagsWithCount } from '../utils/posts'
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from '../utils/settings'

export default defineEventHandler(async (event) => {
  try {
    return await withDb(event, async (db) => {
      const [[userCount], settings, categories, tags] = await Promise.all([
        db.select({ total: count() }).from(users),
        getSiteSettings(db),
        getCategoriesWithCount(db),
        getTagsWithCount(db)
      ])
      return {
        initialized: (userCount?.total || 0) > 0,
        settings,
        categories,
        tags
      }
    })
  } catch {
    return {
      initialized: false,
      settings: DEFAULT_SITE_SETTINGS,
      categories: [],
      tags: []
    }
  }
})
