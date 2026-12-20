import { z } from 'zod'
import { categories, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { normalizeSlug } from '../../../utils/slug'

const schema = z.object({
  name: z.string().trim().min(1, '请输入分类名').max(40),
  slug: z.string().trim().max(60).optional(),
  description: z.string().trim().max(200).optional().nullable(),
  sortOrder: z.number().int().default(0)
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数错误'
    })
  }

  const slug = normalizeSlug(parsed.data.slug || parsed.data.name)
  return await withDb(event, async (db) => {
    const [created] = await db
      .insert(categories)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        sortOrder: parsed.data.sortOrder
      })
      .returning()
    return { category: created }
  })
})
