/**
 * Reloading a document from disk. Only the part of the text that changed is
 * replaced, so the cursor, the scroll position and the undo history around it
 * stay where they were.
 */

export interface TextReplacement {
  readonly from: number
  readonly to: number
  readonly insert: string
}

/** The editor keeps "\n" line breaks whatever the file on disk uses. */
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n')
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff
}

/**
 * The single replacement that turns `current` into the file's text, or null
 * when they already match. Positions never fall inside an emoji or other
 * character stored as two UTF-16 code units.
 */
export function replacementFor(current: string, onDisk: string): TextReplacement | null {
  const next = normalizeNewlines(onDisk)
  if (current === next) return null

  const limit = Math.min(current.length, next.length)
  let start = 0
  while (start < limit && current.charCodeAt(start) === next.charCodeAt(start)) start++
  if (start > 0 && isHighSurrogate(current.charCodeAt(start - 1))) start--

  let end = 0
  while (
    end < limit - start &&
    current.charCodeAt(current.length - 1 - end) === next.charCodeAt(next.length - 1 - end)
  ) {
    end++
  }
  if (end > 0 && isLowSurrogate(current.charCodeAt(current.length - end))) end--

  return { from: start, to: current.length - end, insert: next.slice(start, next.length - end) }
}
