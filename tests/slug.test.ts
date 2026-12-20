import { describe, expect, it } from 'vitest'
import { getClientIp, normalizeSlug } from '../server/utils/slug'

describe('slug & ip utilities', () => {
  it('normalizes mixed CJK and ASCII slugs cleanly', () => {
    expect(normalizeSlug('Hello World! 2026')).toBe('hello-world-2026')
    expect(normalizeSlug('  全屋隐私网关：NAS 方案  ')).toBe('全屋隐私网关nas-方案')
    expect(normalizeSlug('___a---b___')).toBe('a-b')
  })

  it('extracts client IP prioritizing Cloudflare header', () => {
    expect(
      getClientIp({
        node: {
          req: {
            headers: {
              'cf-connecting-ip': '1.2.3.4',
              'x-forwarded-for': '5.6.7.8, 9.9.9.9'
            }
          }
        }
      })
    ).toBe('1.2.3.4')

    expect(
      getClientIp({
        node: {
          req: {
            headers: {
              'x-forwarded-for': '5.6.7.8, 9.9.9.9'
            }
          }
        }
      })
    ).toBe('5.6.7.8')
  })
})
