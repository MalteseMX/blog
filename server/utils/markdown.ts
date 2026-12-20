import { Marked } from 'marked'
import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import type { TocItem } from '../../shared/types/blog'

let highlighterPromise: Promise<HighlighterCore> | null = null

const SUPPORTED_LANGS = new Set([
  'js',
  'javascript',
  'ts',
  'typescript',
  'jsx',
  'tsx',
  'vue',
  'html',
  'css',
  'scss',
  'json',
  'yaml',
  'yml',
  'bash',
  'sh',
  'shell',
  'sql',
  'python',
  'py',
  'go',
  'rust',
  'rs',
  'dockerfile',
  'docker',
  'ini',
  'toml',
  'diff',
  'markdown',
  'md',
  'xml',
  'nginx'
])

async function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [import('shiki/themes/andromeeda.mjs')],
      langs: [
        import('shiki/langs/javascript.mjs'),
        import('shiki/langs/typescript.mjs'),
        import('shiki/langs/jsx.mjs'),
        import('shiki/langs/tsx.mjs'),
        import('shiki/langs/vue.mjs'),
        import('shiki/langs/html.mjs'),
        import('shiki/langs/css.mjs'),
        import('shiki/langs/json.mjs'),
        import('shiki/langs/yaml.mjs'),
        import('shiki/langs/bash.mjs'),
        import('shiki/langs/sql.mjs'),
        import('shiki/langs/python.mjs'),
        import('shiki/langs/go.mjs'),
        import('shiki/langs/rust.mjs'),
        import('shiki/langs/dockerfile.mjs'),
        import('shiki/langs/ini.mjs'),
        import('shiki/langs/toml.mjs'),
        import('shiki/langs/diff.mjs'),
        import('shiki/langs/markdown.mjs'),
        import('shiki/langs/xml.mjs'),
        import('shiki/langs/nginx.mjs')
      ],
      engine: createJavaScriptRegexEngine()
    })
  }
  return highlighterPromise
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

  // Pre-collect async code highlights by storing placeholders
  const codeBlocks: Array<{ token: string; html: string }> = []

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
        let html: string
        if (SUPPORTED_LANGS.has(cleanLang)) {
          try {
            html = highlighter.codeToHtml(text, {
              lang: cleanLang,
              theme: 'andromeeda'
            })
          } catch {
            html = `<pre class="shiki andromeeda" style="background-color:#23262E;color:#D5CED9;overflow-x:auto" tabindex="0"><code>${escapeHtml(text)}</code></pre>`
          }
        } else {
          html = `<pre class="shiki andromeeda" style="background-color:#23262E;color:#D5CED9;overflow-x:auto" tabindex="0" data-language="${escapeHtml(cleanLang)}"><code>${escapeHtml(text)}</code></pre>`
        }
        codeBlocks.push({ token: placeholder, html })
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
    html = html.replace(block.token, block.html)
  }

  const plainSummary = html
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
