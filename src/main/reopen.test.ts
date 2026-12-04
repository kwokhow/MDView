import { describe, expect, it } from 'vitest'
import { normalizeReopenMode, readReopenAnswer, reopenQuestion, shouldRestore } from './reopen'

describe('normalizeReopenMode', () => {
  it.each(['ask', 'always', 'never'] as const)('keeps %s', (mode) => {
    expect(normalizeReopenMode(mode)).toBe(mode)
  })

  it.each([undefined, null, 'sometimes', 3, {}])('asks when the stored value is %s', (raw) => {
    expect(normalizeReopenMode(raw)).toBe('ask')
  })
})

describe('shouldRestore', () => {
  it('follows the answer given when MDView last closed', () => {
    expect(shouldRestore('ask', true)).toBe(true)
    expect(shouldRestore('ask', false)).toBe(false)
  })

  it('ignores that answer once the user has chosen always or never', () => {
    expect(shouldRestore('always', false)).toBe(true)
    expect(shouldRestore('never', true)).toBe(false)
  })
})

describe('reopenQuestion', () => {
  it('names a single file', () => {
    const q = reopenQuestion(['C:\\docs\\notes.md'])
    expect(q.message).toBe('Reopen notes.md next time you start MDView?')
  })

  it('counts several files and lists them by name', () => {
    const q = reopenQuestion(['C:\\docs\\a.md', 'D:/work/b.md'])
    expect(q.message).toBe('Reopen these 2 files next time you start MDView?')
    expect(q.detail.split('\n').slice(0, 2)).toEqual(['a.md', 'b.md'])
  })

  it('stops listing after eight names', () => {
    const paths = Array.from({ length: 11 }, (_, i) => `C:\\docs\\file-${i + 1}.md`)
    const lines = reopenQuestion(paths).detail.split('\n')
    expect(lines).toContain('file-8.md')
    expect(lines).not.toContain('file-9.md')
    expect(lines).toContain('…and 3 more')
  })

  it('says where the choice can be changed later', () => {
    expect(reopenQuestion(['C:\\a.md']).detail).toMatch(/File › Reopen Files at Startup/)
  })
})

describe('readReopenAnswer', () => {
  it('reads the first button as reopen', () => {
    expect(readReopenAnswer(0, false)).toEqual({ proceed: true, reopen: true, remember: false })
  })

  it('reads the second button as start fresh', () => {
    expect(readReopenAnswer(1, false)).toEqual({ proceed: true, reopen: false, remember: false })
  })

  it('remembers the choice when "Don’t ask again" is ticked', () => {
    expect(readReopenAnswer(1, true)).toEqual({ proceed: true, reopen: false, remember: true })
  })

  it.each([2, -1, 7])('keeps MDView open for Cancel, Esc or anything unexpected (%s)', (response) => {
    expect(readReopenAnswer(response, true)).toEqual({ proceed: false })
  })
})
