import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const url = process.env.DATABASE_URL
if (!url) {
  console.warn('[migrate] DATABASE_URL 未设置，跳过自动迁移。')
  process.exit(0)
}

const __dirname = dirname(fileURLToPath(import.meta.url))
const migrationsFolder = resolve(__dirname, '../server/database/migrations')

const client = postgres(url, { max: 1, prepare: false })
const db = drizzle(client)

try {
  console.log('[migrate] 正在同步 PostgreSQL 表结构...')
  await migrate(db, { migrationsFolder })
  console.log('[migrate] PostgreSQL 迁移完成。')
} finally {
  await client.end({ timeout: 5 })
}
