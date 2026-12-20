import type { H3Event } from 'h3'

const ITERATIONS = 100_000
const HASH_LEN = 32

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function fromHex(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2)
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return arr
}

export async function hashUserPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    HASH_LEN * 8
  )
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(bits))}`
}

export async function verifyUserPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
  const iterations = Number(parts[1])
  const salt = fromHex(parts[2]!)
  const expected = parts[3]!

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    HASH_LEN * 8
  )
  const actual = toHex(new Uint8Array(bits))
  if (actual.length !== expected.length) return false

  let diff = 0
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i)
  }
  return diff === 0
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return toHex(new Uint8Array(digest))
}

export interface AdminSessionUser {
  id: string
  email: string
  name: string
  role: string
  avatarUrl?: string | null
}

export async function requireAdmin(event: H3Event): Promise<AdminSessionUser> {
  const session = await getUserSession(event)
  const user = session?.user as AdminSessionUser | undefined
  if (!user?.id) {
    throw createError({
      statusCode: 401,
      statusMessage: '请先登录管理后台'
    })
  }
  return user
}

export async function getOptionalAdmin(event: H3Event): Promise<AdminSessionUser | null> {
  try {
    const session = await getUserSession(event)
    const user = session?.user as AdminSessionUser | undefined
    return user?.id ? user : null
  } catch {
    return null
  }
}
