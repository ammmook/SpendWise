import type { ReactNode } from 'react'

// **bold** and *italic* only, built as React nodes (never innerHTML). Unclosed markers (mid-stream) stay as plain text.
const TOKEN = /\*\*(?!\s)([^*\n]*[^*\s])\*\*|\*(?![\s*])([^*\n]*[^*\s])\*/g

export function inlineMd(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    out.push(m[1] !== undefined ? <strong key={at}>{m[1]}</strong> : <em key={at}>{m[2]}</em>)
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
