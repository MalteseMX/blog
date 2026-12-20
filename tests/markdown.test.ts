import { describe, expect, it } from 'vitest'
import { compilePostMarkdown, renderCommentMarkdown } from '../server/utils/markdown'

describe('markdown compiler & sanitizer', () => {
  it('compiles headings into unique TOC entries and highlights code with Shiki', async () => {
    const md = `## 介绍\n\n第一段文字。\n\n### 子标题\n\n## 介绍\n\n\`\`\`ts\nconst x: number = 42\n\`\`\``
    const res = await compilePostMarkdown(md)

    expect(res.toc).toEqual([
      { id: '介绍', text: '介绍', depth: 2 },
      { id: '子标题', text: '子标题', depth: 3 },
      { id: '介绍-1', text: '介绍', depth: 2 }
    ])
    expect(res.html).toContain('id="介绍"')
    expect(res.html).toContain('id="介绍-1"')
    expect(res.html).toContain('shiki')
    expect(res.html).toContain('--shiki-light')
    expect(res.html).toContain('--shiki-dark')
    expect(res.plainSummary).toContain('第一段文字')
    expect(res.plainSummary).not.toContain('const x')
  })

  it('adds lazy loading to images and rel/target to external links', async () => {
    const res = await compilePostMarkdown(
      '![alt](/media/demo.webp) [外链](https://example.com) [XSS](javascript:alert(1))'
    )
    expect(res.html).toContain('loading="lazy"')
    expect(res.html).toContain('target="_blank" rel="noopener noreferrer"')
    expect(res.html).not.toContain('javascript:')
  })

  it('escapes raw HTML and blocks XSS in comments', async () => {
    const html = await renderCommentMarkdown(
      '你好 <script>alert(1)</script> [点我](javascript:evil()) **加粗**'
    )
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('<strong>加粗</strong>')
  })
})
