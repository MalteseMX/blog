import { count } from 'drizzle-orm'
import { users, withDb } from '../database'
import { ensureDatabaseSchema } from '../database/bootstrap'

export default defineEventHandler(async (event) => {
  try {
    const initialized = await withDb(event, async (db) => {
      await ensureDatabaseSchema(db)
      const [row] = await db.select({ total: count() }).from(users)
      return (row?.total || 0) > 0
    })
    return { initialized }
  } catch (err: any) {
    return {
      initialized: false,
      dbError: err?.message || '无法连接数据库，请先配置 DATABASE_URL 环境变量。'
    }
  }
})
