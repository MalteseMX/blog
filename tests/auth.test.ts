import { describe, expect, it } from 'vitest'
import { hashUserPassword, sha256Hex, verifyUserPassword } from '../server/utils/auth'

describe('auth utilities', () => {
  it('hashes and verifies passwords via PBKDF2', async () => {
    const hash = await hashUserPassword('my-strong-password-123')
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true)
    expect(await verifyUserPassword('my-strong-password-123', hash)).toBe(true)
    expect(await verifyUserPassword('wrong-password', hash)).toBe(false)
  })

  it('rejects malformed password hash strings', async () => {
    expect(await verifyUserPassword('abc', 'invalid-format')).toBe(false)
  })

  it('produces deterministic SHA-256 hex digests', async () => {
    const digest = await sha256Hex('hello@example.com')
    expect(digest).toHaveLength(64)
    expect(digest).toBe(await sha256Hex('hello@example.com'))
  })
})
