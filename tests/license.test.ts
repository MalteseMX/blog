import { describe, expect, it } from 'vitest'
import { LICENSE_NONE, resolvePostLicense } from '../shared/utils/license'

describe('resolvePostLicense', () => {
  it('returns null when neither post nor global license is configured', () => {
    expect(resolvePostLicense(null, '')).toBeNull()
    expect(resolvePostLicense('', '')).toBeNull()
  })

  it('inherits global default license when post license is empty', () => {
    const resolved = resolvePostLicense(null, 'CC BY-NC-SA 4.0')
    expect(resolved).toMatchObject({
      id: 'CC BY-NC-SA 4.0',
      name: 'CC BY-NC-SA 4.0',
      isCustom: false,
      isCreativeCommons: true
    })
    expect(resolved?.url).toContain('creativecommons.org')
  })

  it('overrides global default when post has its own license', () => {
    const resolved = resolvePostLicense('CC BY 4.0', 'CC BY-NC-SA 4.0')
    expect(resolved?.id).toBe('CC BY 4.0')
    expect(resolved?.isCustom).toBe(false)
  })

  it('hides license for a specific post when set to none', () => {
    expect(resolvePostLicense(LICENSE_NONE, 'CC BY-NC-SA 4.0')).toBeNull()
  })

  it('supports custom license text for both global and per-post config', () => {
    expect(resolvePostLicense(null, 'MIT License')).toMatchObject({
      name: 'MIT License',
      isCustom: true,
      isCreativeCommons: false,
      url: ''
    })
    expect(resolvePostLicense('本文仅限本站阅读', 'CC BY 4.0')).toMatchObject({
      name: '本文仅限本站阅读',
      isCustom: true
    })
  })
})
