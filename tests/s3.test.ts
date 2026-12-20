import { afterEach, describe, expect, it, vi } from 'vitest'
import { s3PutObject, type S3Config } from '../server/utils/s3'

const cfg: S3Config = {
  endpoint: 'http://localhost:9000',
  region: 'us-east-1',
  bucket: 'blog-media',
  accessKeyId: 'rustfsadmin',
  secretAccessKey: 'rustfsadmin'
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('S3 / RustFS SigV4 client', () => {
  it('signs PUT requests with AWS4-HMAC-SHA256 and auto-creates bucket on 404', async () => {
    const calls: Array<{ url: string; method: string; auth: string }> = []
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const headers = (init?.headers || {}) as Record<string, string>
      calls.push({
        url: String(url),
        method: init?.method || 'GET',
        auth: headers.Authorization || ''
      })
      if (calls.length === 1) {
        return new Response('NoSuchBucket', { status: 404 })
      }
      return new Response('', { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)

    await s3PutObject(cfg, 'uploads/2026/12/test.png', new Uint8Array([1, 2, 3]), 'image/png')

    expect(calls).toHaveLength(3)
    expect(calls[0]!.url).toBe('http://localhost:9000/blog-media/uploads/2026/12/test.png')
    expect(calls[0]!.auth).toContain('AWS4-HMAC-SHA256 Credential=rustfsadmin/')
    expect(calls[1]!.url).toBe('http://localhost:9000/blog-media')
    expect(calls[1]!.method).toBe('PUT')
    expect(calls[2]!.url).toBe('http://localhost:9000/blog-media/uploads/2026/12/test.png')
  })
})
