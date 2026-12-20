import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import type { H3Event } from 'h3'
import * as schema from './schema'

export type Database = ReturnType<typeof drizzle<typeof schema>>

let devClient: ReturnType<typeof postgres> | null = null
let devDb: Database | null = null

function resolveConnectionString(event?: H3Event): { url: string; isCloudflare: boolean } {
  const cfEnv = (event?.context as any)?.cloudflare?.env
  const isCloudflare = Boolean(cfEnv)

  if (cfEnv?.HYPERDRIVE?.connectionString) {
    return { url: cfEnv.HYPERDRIVE.connectionString as string, isCloudflare }
  }

  const runtimeUrl = event ? useRuntimeConfig(event).databaseUrl : ''
  const url = (cfEnv?.DATABASE_URL as string) || runtimeUrl || process.env.DATABASE_URL || ''

  if (!url) {
    throw createError({
      statusCode: 500,
      statusMessage: 'DATABASE_URL 未配置，请检查环境变量或 Cloudflare Hyperdrive 绑定。'
    })
  }

  return { url, isCloudflare }
}

/**
 * Cloudflare Workers 安全的数据库执行器：
 * - 本地开发：复用连接池单例
 * - Workers 生产：单请求短连接并在请求结束时关闭（配合 Hyperdrive 自动复用连接池）
 */
export async function withDb<T>(
  event: H3Event | undefined,
  fn: (db: Database) => Promise<T>
): Promise<T> {
  const { url, isCloudflare } = resolveConnectionString(event)

  if (!isCloudflare) {
    if (!devDb) {
      devClient = postgres(url, { max: 5, prepare: false })
      devDb = drizzle(devClient, { schema })
    }
    return fn(devDb)
  }

  const client = postgres(url, {
    max: 1,
    fetch_types: false,
    prepare: false
  })
  const db = drizzle(client, { schema })

  try {
    return await fn(db)
  } finally {
    const closePromise = client.end({ timeout: 2 }).catch(() => {})
    const cfContext = (event?.context as any)?.cloudflare?.context
    if (typeof cfContext?.waitUntil === 'function') {
      cfContext.waitUntil(closePromise)
    } else if (typeof (event as any)?.waitUntil === 'function') {
      ;(event as any).waitUntil(closePromise)
    } else {
      await closePromise
    }
  }
}

export * from './schema'
