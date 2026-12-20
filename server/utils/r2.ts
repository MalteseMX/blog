import type { H3Event } from 'h3'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { s3DeleteObject, s3GetObject, s3PutObject, type S3Config } from './s3'

interface R2BucketLike {
  put: (
    key: string,
    value: ArrayBuffer | Uint8Array | ReadableStream | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
  ) => Promise<unknown>
  get: (key: string) => Promise<{
    body: ReadableStream
    arrayBuffer: () => Promise<ArrayBuffer>
    httpMetadata?: { contentType?: string; cacheControl?: string }
    size: number
    httpEtag?: string
  } | null>
  delete: (key: string) => Promise<void>
}

function getR2Bucket(event: H3Event): R2BucketLike | null {
  const cfEnv = (event.context as any)?.cloudflare?.env
  return (cfEnv?.R2 as R2BucketLike) || null
}

function getS3Config(event: H3Event): S3Config | null {
  const cfg = useRuntimeConfig(event)
  const endpoint = cfg.s3Endpoint || process.env.S3_ENDPOINT || ''
  const accessKeyId = cfg.s3AccessKeyId || process.env.S3_ACCESS_KEY_ID || ''
  const secretAccessKey = cfg.s3SecretAccessKey || process.env.S3_SECRET_ACCESS_KEY || ''
  const bucket = cfg.s3Bucket || process.env.S3_BUCKET || 'blog-media'
  const region = cfg.s3Region || process.env.S3_REGION || 'us-east-1'

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    return null
  }
  return { endpoint, region, bucket, accessKeyId, secretAccessKey }
}

export function buildMediaPublicUrl(event: H3Event, key: string): string {
  const cfEnv = (event.context as any)?.cloudflare?.env
  const configured =
    (cfEnv?.NUXT_R2_PUBLIC_URL as string) ||
    useRuntimeConfig(event).r2PublicUrl ||
    process.env.S3_PUBLIC_URL ||
    ''
  const cleanKey = key.replace(/^\/+/, '')
  if (configured) {
    return `${configured.replace(/\/+$/, '')}/${cleanKey}`
  }
  return `/media/${cleanKey}`
}

export function generateMediaKey(originalFilename: string): string {
  const now = new Date()
  const yyyy = now.getUTCFullYear()
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const extMatch = originalFilename.toLowerCase().match(/\.([a-z0-9]{1,8})$/)
  const ext = extMatch ? extMatch[1] : 'bin'
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  return `uploads/${yyyy}/${mm}/${id}.${ext}`
}

const LOCAL_MEDIA_ROOT = join(process.cwd(), '.data', 'media')

/**
 * 存储优先级：
 * 1. Cloudflare Workers R2 Binding (env.R2)
 * 2. S3 兼容存储（本地 Docker RustFS 或外部 S3/R2 HTTP API）
 * 3. 本地磁盘兜底 (.data/media/)
 */
export async function putMediaObject(
  event: H3Event,
  key: string,
  data: Uint8Array,
  mimeType: string
): Promise<string> {
  const bucket = getR2Bucket(event)
  if (bucket) {
    await bucket.put(key, data, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    })
    return buildMediaPublicUrl(event, key)
  }

  const s3 = getS3Config(event)
  if (s3) {
    await s3PutObject(s3, key, data, mimeType)
    return buildMediaPublicUrl(event, key)
  }

  const targetPath = join(LOCAL_MEDIA_ROOT, key)
  await mkdir(dirname(targetPath), { recursive: true })
  await writeFile(targetPath, data)
  await writeFile(`${targetPath}.meta.json`, JSON.stringify({ contentType: mimeType }))
  return buildMediaPublicUrl(event, key)
}

export async function getMediaObject(
  event: H3Event,
  key: string
): Promise<{ body: Uint8Array | ReadableStream; contentType: string; etag?: string } | null> {
  const cleanKey = key.replace(/^\/+/, '')
  if (cleanKey.includes('..')) return null

  const bucket = getR2Bucket(event)
  if (bucket) {
    const obj = await bucket.get(cleanKey)
    if (!obj) return null
    return {
      body: obj.body,
      contentType: obj.httpMetadata?.contentType || 'application/octet-stream',
      etag: obj.httpEtag
    }
  }

  const s3 = getS3Config(event)
  if (s3) {
    return await s3GetObject(s3, cleanKey)
  }

  try {
    const targetPath = join(LOCAL_MEDIA_ROOT, cleanKey)
    const buf = await readFile(targetPath)
    let contentType = 'application/octet-stream'
    try {
      const metaRaw = await readFile(`${targetPath}.meta.json`, 'utf8')
      contentType = JSON.parse(metaRaw).contentType || contentType
    } catch {
      // 元数据文件缺失时回退默认 Content-Type
    }
    return { body: buf, contentType }
  } catch {
    return null
  }
}

export async function deleteMediaObject(event: H3Event, key: string): Promise<void> {
  const cleanKey = key.replace(/^\/+/, '')
  if (cleanKey.includes('..')) return

  const bucket = getR2Bucket(event)
  if (bucket) {
    await bucket.delete(cleanKey)
    return
  }

  const s3 = getS3Config(event)
  if (s3) {
    await s3DeleteObject(s3, cleanKey)
    return
  }

  try {
    const targetPath = join(LOCAL_MEDIA_ROOT, cleanKey)
    await unlink(targetPath).catch(() => {})
    await unlink(`${targetPath}.meta.json`).catch(() => {})
  } catch {
    // 忽略本地文件不存在的情况
  }
}
