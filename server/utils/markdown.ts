import { Marked } from 'marked'
import { bundledLanguages } from 'shiki/bundle/web'
import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import type { TocItem } from '../../shared/types/blog'

let highlighterPromise: Promise<HighlighterCore> | null = null

async function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [import('shiki/themes/vitesse-light.mjs'), import('shiki/themes/vitesse-dark.mjs')],
      langs: [],
      engine: createJavaScriptRegexEngine()
    })
  }
  return highlighterPromise
}

async function ensureLanguageLoaded(highlighter: HighlighterCore, lang: string): Promise<boolean> {
  if (!lang || lang === 'text' || lang === 'plaintext' || lang === 'txt') return false
  if (highlighter.getLoadedLanguages().includes(lang)) return true
  const loader = bundledLanguages[lang as keyof typeof bundledLanguages]
  if (!loader) return false
  await highlighter.loadLanguage(loader)
  return true
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function headingToSlug(rawText: string, seen: Map<string, number>): string {
  const plain =
    rawText
      .replace(/<[^>]+>/g, '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section'

  const count = seen.get(plain) || 0
  seen.set(plain, count + 1)
  return count === 0 ? plain : `${plain}-${count}`
}

export async function compilePostMarkdown(markdown: string): Promise<{
  html: string
  toc: TocItem[]
  plainSummary: string
}> {
  const toc: TocItem[] = []
  const slugCount = new Map<string, number>()
  const highlighter = await getHighlighter()

  // Pre-collect code blocks and highlight asynchronously with on-demand Shiki language loading
  const codeBlocks: Array<{ token: string; text: string; lang: string }> = []

  const marked = new Marked({
    gfm: true,
    breaks: false
  })

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const rendered = this.parser.parseInline(tokens)
        const plainText = rendered.replace(/<[^>]+>/g, '').trim()
        const id = headingToSlug(plainText, slugCount)
        if (depth === 2 || depth === 3 || depth === 4) {
          toc.push({ id, text: plainText, depth })
        }
        return `<h${depth} id="${escapeHtml(id)}">${rendered}</h${depth}>\n`
      },
      code({ text, lang }) {
        const cleanLang = (lang || '').trim().toLowerCase().split(/\s+/)[0] || 'text'
        const placeholder = `<!--SHIKI_BLOCK_${codeBlocks.length}-->`
        codeBlocks.push({ token: placeholder, text, lang: cleanLang })
        return `${placeholder}\n`
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens)
        const safeHref = sanitizeUrl(href || '')
        const isExternal = /^https?:\/\//i.test(safeHref)
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
        const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
        return `<a href="${escapeHtml(safeHref)}"${titleAttr}${targetAttr}>${text}</a>`
      },
      image({ href, title, text }) {
        const safeHref = sanitizeUrl(href || '')
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
        return `<img src="${escapeHtml(safeHref)}" alt="${escapeHtml(text || '')}"${titleAttr} loading="lazy" decoding="async" />`
      }
    }
  })

  let html = await marked.parse(markdown || '')
  for (const block of codeBlocks) {
    let innerHtml: string
    const loaded = await ensureLanguageLoaded(highlighter, block.lang)
    if (loaded) {
      try {
        innerHtml = highlighter.codeToHtml(block.text, {
          lang: block.lang,
          themes: {
            light: 'vitesse-light',
            dark: 'vitesse-dark'
          },
          defaultColor: false
        })
      } catch {
        innerHtml = `<pre class="shiki shiki-themes" tabindex="0"><code>${escapeHtml(block.text)}</code></pre>`
      }
    } else {
      innerHtml = `<pre class="shiki shiki-themes" tabindex="0" data-language="${escapeHtml(block.lang)}"><code>${escapeHtml(block.text)}</code></pre>`
    }
    const wrappedHtml = `<div class="code-block-wrapper not-prose" data-code-block><span class="code-block-lang">${escapeHtml(block.lang)}</span><button type="button" class="code-copy-btn" data-copy-code>复制</button>${innerHtml}</div>`
    html = html.replace(block.token, wrappedHtml)
  }

  const plainSummary = html
    .replace(/<div class="code-block-wrapper[\s\S]*?<\/pre><\/div>/gi, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)

  return { html, toc, plainSummary }
}

function sanitizeUrl(url: string): string {
  const trimmed = url.trim()
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return '#'
  }
  return trimmed
}

/**
 * 评论区严格安全 Markdown 渲染：
 * 禁用一切原始 HTML 注入，仅渲染安全子集
 */
export async function renderCommentMarkdown(markdown: string): Promise<string> {
  const escapedInput = escapeHtml(markdown.trim())
  const commentMarked = new Marked({
    gfm: true,
    breaks: true
  })

  commentMarked.use({
    renderer: {
      html({ text }) {
        return escapeHtml(text)
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens)
        const safeHref = sanitizeUrl(href || '')
        return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>`
      },
      image({ href, text }) {
        const safeHref = sanitizeUrl(href || '')
        return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer nofollow">[图片: ${escapeHtml(text || safeHref)}]</a>`
      },
      heading({ tokens }) {
        return `<p><strong>${this.parser.parseInline(tokens)}</strong></p>`
      }
    }
  })

  return await commentMarked.parse(escapedInput)
}
