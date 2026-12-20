export function normalizeSlug(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return cleaned || `item-${Date.now().toString(36)}`
}

export function getClientIp(event: {
  headers?: Headers
  node?: {
    req?: {
      headers?: Record<string, string | string[] | undefined>
      socket?: { remoteAddress?: string }
    }
  }
}): string {
  const headers = event.node?.req?.headers || {}
  const cfIp = headers['cf-connecting-ip']
  if (typeof cfIp === 'string' && cfIp) return cfIp
  const forwarded = headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded) {
    return forwarded.split(',')[0]?.trim() || '0.0.0.0'
  }
  return event.node?.req?.socket?.remoteAddress || '0.0.0.0'
}
