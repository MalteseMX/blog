/**
 * 零外部依赖的 Web Crypto AWS Signature V4 S3 客户端
 * 兼容 RustFS、Cloudflare R2 S3 API、AWS S3 等，完全支持 Node.js 与 Cloudflare Workers
 */

export interface S3Config {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

const encoder = new TextEncoder()

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function sha256HexBytes(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === 'string' ? encoder.encode(data) : data
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return toHex(digest)
}

async function hmacSha256(key: Uint8Array | string, data: string): Promise<Uint8Array> {
  const keyBytes = typeof key === 'string' ? encoder.encode(key) : key
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(data))
  return new Uint8Array(sig)
}

function encodeS3Path(key: string): string {
  return key
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
}

async function signedS3Request(
  cfg: S3Config,
  method: 'GET' | 'PUT' | 'DELETE',
  key: string,
  options?: { body?: Uint8Array; contentType?: string; cacheControl?: string }
): Promise<Response> {
  const base = cfg.endpoint.replace(/\/+$/, '')
  const encodedKey = key ? encodeS3Path(key) : ''
  const fullUrl = new URL(
    encodedKey
      ? `${base}/${encodeURIComponent(cfg.bucket)}/${encodedKey}`
      : `${base}/${encodeURIComponent(cfg.bucket)}`
  )

  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = await sha256HexBytes(options?.body ?? '')

  const headers: Record<string, string> = {
    host: fullUrl.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate
  }
  if (options?.contentType) {
    headers['content-type'] = options.contentType
  }
  if (options?.cacheControl) {
    headers['cache-control'] = options.cacheControl
  }

  const sortedKeys = Object.keys(headers).sort()
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]!.trim()}\n`).join('')
  const signedHeaders = sortedKeys.join(';')

  const canonicalRequest = [
    method,
    fullUrl.pathname,
    fullUrl.searchParams.toString(),
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n')

  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    await sha256HexBytes(canonicalRequest)
  ].join('\n')

  const kDate = await hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp)
  const kRegion = await hmacSha256(kDate, cfg.region)
  const kService = await hmacSha256(kRegion, 's3')
  const kSigning = await hmacSha256(kService, 'aws4_request')
  const signature = toHex(await hmacSha256(kSigning, stringToSign))

  const fetchHeaders: Record<string, string> = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  }
  if (options?.contentType) fetchHeaders['content-type'] = options.contentType
  if (options?.cacheControl) fetchHeaders['cache-control'] = options.cacheControl

  return fetch(fullUrl.toString(), {
    method,
    headers: fetchHeaders,
    body: options?.body ? (options.body as BodyInit) : undefined
  })
}

export async function s3EnsureBucket(cfg: S3Config): Promise<void> {
  const res = await signedS3Request(cfg, 'PUT', '')
  // 200 OK / 409 BucketAlreadyOwnedByYou 均视为就绪
  if (!res.ok && res.status !== 409) {
    const errText = await res.text().catch(() => '')
    throw new Error(`S3 create bucket failed (${res.status}): ${errText.slice(0, 200)}`)
  }
}

export async function s3PutObject(
  cfg: S3Config,
  key: string,
  data: Uint8Array,
  contentType: string
): Promise<void> {
  let res = await signedS3Request(cfg, 'PUT', key, {
    body: data,
    contentType,
    cacheControl: 'public, max-age=31536000, immutable'
  })

  // RustFS 首次使用时若 Bucket 尚未创建，自动建桶并重试一次
  if (res.status === 404) {
    await s3EnsureBucket(cfg)
    res = await signedS3Request(cfg, 'PUT', key, {
      body: data,
      contentType,
      cacheControl: 'public, max-age=31536000, immutable'
    })
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`S3 PUT failed (${res.status}): ${errText.slice(0, 200)}`)
  }
}

export async function s3GetObject(
  cfg: S3Config,
  key: string
): Promise<{ body: Uint8Array; contentType: string; etag?: string } | null> {
  const res = await signedS3Request(cfg, 'GET', key)
  if (res.status === 404) return null
  if (!res.ok) {
    throw new Error(`S3 GET failed (${res.status})`)
  }
  const buf = new Uint8Array(await res.arrayBuffer())
  return {
    body: buf,
    contentType: res.headers.get('content-type') || 'application/octet-stream',
    etag: res.headers.get('etag') || undefined
  }
}

export async function s3DeleteObject(cfg: S3Config, key: string): Promise<void> {
  const res = await signedS3Request(cfg, 'DELETE', key)
  if (!res.ok && res.status !== 404) {
    throw new Error(`S3 DELETE failed (${res.status})`)
  }
}
