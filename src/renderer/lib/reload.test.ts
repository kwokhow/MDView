import { describe, expect, it } from 'vitest'
import { normalizeNewlines, replacementFor } from './reload'

/** Apply a replacement the way the editor would. */
function apply(text: string, change: { from: number; to: number; insert: string } | null): string {
  return change ? text.slice(0, change.from) + change.insert + text.slice(change.to) : text
}

describe('normalizeNewlines', () => {
  it('turns Windows and old Mac line endings into the editor’s', () => {
    expect(normalizeNewlines('a\r\nb\rc\n')).toBe('a\nb\nc\n')
  })
})

describe('replacementFor', () => {
  it('is null when the file on disk matches the document', () => {
    expect(replacementFor('# Title\n\ntext\n', '# Title\n\ntext\n')).toBeNull()
  })

  it('treats a file saved with Windows line endings as unchanged', () => {
    expect(replacementFor('a\nb\n', 'a\r\nb\r\n')).toBeNull()
  })

  it('replaces only the part that changed, so the text around it keeps its place', () => {
    const before = '# Title\n\nalpha\n\n## End\n'
    const after = '# Title\n\nbeta\n\n## End\n'
    // "alpha" → "beta" share their last letter, so only "alph" is replaced.
    expect(replacementFor(before, after)).toEqual({ from: 9, to: 13, insert: 'bet' })
  })

  it.each([
    ['added at the start', 'body\n', 'new\nbody\n'],
    ['added at the end', 'body\n', 'body\nmore\n'],
    ['removed from the middle', 'a\nb\nc\n', 'a\nc\n'],
    ['emptied', 'something\n', ''],
    ['filled from empty', '', 'something\n'],
    ['a repeated run grown', 'aaaa', 'aaaaaa'],
    ['a repeated run shrunk', 'abab\nabab', 'abab'],
    ['saved on Windows and changed', 'x\ny\n', 'x\r\nz\r\n']
  ])('rebuilds the file exactly when text is %s', (_label, before, after) => {
    expect(apply(before, replacementFor(before, after))).toBe(normalizeNewlines(after))
  })

  it('never splits an emoji, which is two characters to the editor', () => {
    // 😀 and 😁 share their first half, so a naive comparison would cut between the halves.
    const change = replacementFor('a😀b', 'a😁b')
    expect(change).toEqual({ from: 1, to: 3, insert: '😁' })
  })

  it('never splits an emoji whose second half matches', () => {
    // U+1F600 and U+1FA00 differ in their first half and share their second.
    const change = replacementFor('x😀y', 'x🨀y')
    expect(change).toEqual({ from: 1, to: 3, insert: '🨀' })
  })
})
