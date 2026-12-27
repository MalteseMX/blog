export interface LicensePreset {
  id: string
  name: string
  description: string
  url: string
}

export const LICENSE_NONE = 'none'

export const LICENSE_PRESETS: LicensePreset[] = [
  {
    id: 'CC BY 4.0',
    name: 'CC BY 4.0',
    description: '知识共享署名 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by/4.0/deed.zh-hans'
  },
  {
    id: 'CC BY-SA 4.0',
    name: 'CC BY-SA 4.0',
    description: '知识共享署名-相同方式共享 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hans'
  },
  {
    id: 'CC BY-NC 4.0',
    name: 'CC BY-NC 4.0',
    description: '知识共享署名-非商业性使用 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans'
  },
  {
    id: 'CC BY-NC-SA 4.0',
    name: 'CC BY-NC-SA 4.0',
    description: '知识共享署名-非商业性使用-相同方式共享 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans'
  },
  {
    id: 'CC BY-ND 4.0',
    name: 'CC BY-ND 4.0',
    description: '知识共享署名-禁止演绎 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by-nd/4.0/deed.zh-hans'
  },
  {
    id: 'CC BY-NC-ND 4.0',
    name: 'CC BY-NC-ND 4.0',
    description: '知识共享署名-非商业性使用-禁止演绎 4.0 国际许可协议',
    url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans'
  },
  {
    id: 'CC0 1.0',
    name: 'CC0 1.0',
    description: 'CC0 1.0 通用公共领域奉献',
    url: 'https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hans'
  },
  {
    id: 'All Rights Reserved',
    name: '保留所有权利',
    description: '本文保留所有权利，未经作者许可禁止转载',
    url: ''
  }
]

export interface ResolvedLicense {
  id: string
  name: string
  description: string
  url: string
  isCustom: boolean
  isCreativeCommons: boolean
}

export function findLicensePreset(value: string | null | undefined): LicensePreset | null {
  const trimmed = (value || '').trim()
  if (!trimmed) return null
  return LICENSE_PRESETS.find((p) => p.id === trimmed) || null
}

export function resolvePostLicense(
  postLicense: string | null | undefined,
  defaultLicense: string | null | undefined
): ResolvedLicense | null {
  const own = (postLicense || '').trim()
  if (own === LICENSE_NONE) return null

  const effective = own || (defaultLicense || '').trim()
  if (!effective || effective === LICENSE_NONE) return null

  const preset = findLicensePreset(effective)
  if (preset) {
    return {
      ...preset,
      isCustom: false,
      isCreativeCommons: preset.id.startsWith('CC')
    }
  }

  return {
    id: effective,
    name: effective,
    description: '',
    url: '',
    isCustom: true,
    isCreativeCommons: false
  }
}
