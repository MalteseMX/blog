/**
 * 使用浏览器原生 CSS Custom Highlight API（CSS.highlights）为 Vditor IR 模式下
 * 处于编辑态的代码块（.vditor-ir__marker--pre > code）提供实时语法高亮：
 * - 不修改 contenteditable 内的任何 DOM 节点，绝不重置光标、不影响中文输入法与撤销栈
 * - 复用 Vditor 已加载的本地 window.hljs 词法分析器，零额外语言表硬编码
 */

const TOKEN_GROUPS = [
  'comment',
  'keyword',
  'string',
  'number',
  'title',
  'type',
  'name',
  'attr'
] as const

type TokenGroup = (typeof TOKEN_GROUPS)[number]

function mapHljsClassToGroup(el: HTMLElement): TokenGroup | null {
  const cls = el.classList
  if (cls.contains('hljs-comment') || cls.contains('hljs-quote')) return 'comment'
  if (
    cls.contains('hljs-keyword') ||
    cls.contains('hljs-selector-tag') ||
    cls.contains('hljs-meta')
  ) {
    return 'keyword'
  }
  if (
    cls.contains('hljs-string') ||
    cls.contains('hljs-template-tag') ||
    cls.contains('hljs-addition')
  ) {
    return 'string'
  }
  if (
    cls.contains('hljs-number') ||
    cls.contains('hljs-literal') ||
    cls.contains('hljs-variable') ||
    cls.contains('hljs-template-variable')
  ) {
    return 'number'
  }
  if (cls.contains('hljs-title') || cls.contains('hljs-section')) return 'title'
  if (cls.contains('hljs-type') || cls.contains('hljs-built_in') || cls.contains('hljs-class')) {
    return 'type'
  }
  if (cls.contains('hljs-name') || cls.contains('hljs-tag') || cls.contains('hljs-deletion')) {
    return 'name'
  }
  if (
    cls.contains('hljs-attribute') ||
    cls.contains('hljs-attr') ||
    cls.contains('hljs-property') ||
    cls.contains('hljs-symbol') ||
    cls.contains('hljs-bullet')
  ) {
    return 'attr'
  }
  return null
}

function collectTextNodes(root: Node): Array<{ node: Text; start: number; end: number }> {
  const entries: Array<{ node: Text; start: number; end: number }> = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let offset = 0
  let current = walker.nextNode()
  while (current) {
    const textNode = current as Text
    const len = textNode.nodeValue?.length || 0
    if (len > 0) {
      entries.push({ node: textNode, start: offset, end: offset + len })
      offset += len
    }
    current = walker.nextNode()
  }
  return entries
}

function createTextRange(
  entries: Array<{ node: Text; start: number; end: number }>,
  from: number,
  to: number
): Range | null {
  if (from >= to || !entries.length) return null
  let startNode: Text | null = null
  let startOffset = 0
  let endNode: Text | null = null
  let endOffset = 0

  for (const entry of entries) {
    if (!startNode && from >= entry.start && from < entry.end) {
      startNode = entry.node
      startOffset = from - entry.start
    }
    if (to > entry.start && to <= entry.end) {
      endNode = entry.node
      endOffset = to - entry.start
      break
    }
  }

  if (!startNode || !endNode) return null
  const range = document.createRange()
  range.setStart(startNode, startOffset)
  range.setEnd(endNode, endOffset)
  return range
}

function extractTokenSpans(
  highlightedHtml: string
): Array<{ group: TokenGroup; start: number; end: number }> {
  const container = document.createElement('div')
  container.innerHTML = highlightedHtml

  const spans: Array<{ group: TokenGroup; start: number; end: number }> = []
  let offset = 0

  function walk(node: Node, inheritedGroup: TokenGroup | null) {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = node.nodeValue?.length || 0
      if (len > 0) {
        if (inheritedGroup) {
          spans.push({ group: inheritedGroup, start: offset, end: offset + len })
        }
        offset += len
      }
      return
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement
      const nextGroup = mapHljsClassToGroup(el) ?? inheritedGroup
      for (const child of Array.from(el.childNodes)) {
        walk(child, nextGroup)
      }
    }
  }

  walk(container, null)
  return spans
}

export function clearEditingCodeHighlights() {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return
  for (const theme of ['light', 'dark'] as const) {
    for (const group of TOKEN_GROUPS) {
      CSS.highlights.delete(`vditor-${theme}-${group}`)
    }
  }
}

export function syncEditingCodeHighlights(rootEl: HTMLElement | null, isDark: boolean) {
  if (typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') {
    return
  }

  clearEditingCodeHighlights()
  if (!rootEl) return

  const hljs = (
    window as unknown as {
      hljs?: {
        getLanguage?: (lang: string) => unknown
        highlight?: (
          code: string,
          opts: { language: string; ignoreIllegals: boolean }
        ) => { value: string }
        highlightAuto?: (code: string) => { value: string }
      }
    }
  ).hljs

  if (!hljs?.highlight) return

  const expandedBlocks = rootEl.querySelectorAll<HTMLElement>(
    '.vditor-ir__node--expand[data-type="code-block"]'
  )
  if (!expandedBlocks.length) return

  const groupedRanges: Record<TokenGroup, Range[]> = {
    comment: [],
    keyword: [],
    string: [],
    number: [],
    title: [],
    type: [],
    name: [],
    attr: []
  }

  for (const block of expandedBlocks) {
    const codeEl = block.querySelector<HTMLElement>('.vditor-ir__marker--pre > code')
    if (!codeEl) continue

    const entries = collectTextNodes(codeEl)
    if (!entries.length) continue

    const rawText = entries.map((e) => e.node.nodeValue || '').join('')
    // 将零宽光标占位符替换为等长空格，既不破坏偏移映射又避免打断词法高亮
    const cleanText = rawText.replace(/\u200B/g, ' ')
    if (!cleanText.trim()) continue

    const rawLang =
      block
        .querySelector<HTMLElement>('.vditor-ir__marker--info')
        ?.textContent?.replace(/\u200B/g, '')
        .trim()
        .toLowerCase()
        .split(/\s+/)[0] || ''

    let html = ''
    try {
      if (rawLang && hljs.getLanguage?.(rawLang)) {
        html = hljs.highlight(cleanText, { language: rawLang, ignoreIllegals: true }).value
      } else if (hljs.highlightAuto) {
        html = hljs.highlightAuto(cleanText).value
      }
    } catch {
      continue
    }

    if (!html) continue

    const tokens = extractTokenSpans(html)
    for (const token of tokens) {
      const range = createTextRange(entries, token.start, token.end)
      if (range) {
        groupedRanges[token.group].push(range)
      }
    }
  }

  const themePrefix = isDark ? 'dark' : 'light'
  for (const group of TOKEN_GROUPS) {
    const ranges = groupedRanges[group]
    if (ranges.length) {
      CSS.highlights.set(`vditor-${themePrefix}-${group}`, new Highlight(...ranges))
    }
  }
}
