/**
 * Whether the files open when MDView closes come back at the next start.
 * The user is asked on closing unless they have chosen "always" or "never".
 *
 * Pure so it can be tested without Electron.
 */

export type ReopenMode = 'ask' | 'always' | 'never'

export const REOPEN_MODES: readonly ReopenMode[] = ['ask', 'always', 'never']

/** Buttons of the closing question, in the order readReopenAnswer expects. */
export const REOPEN_BUTTONS: readonly string[] = ['Reopen Next Time', "Don't Reopen", 'Cancel']
export const REOPEN_CANCEL_ID = 2

/** Longer lists are cut short; a dialog full of file names helps nobody. */
const MAX_LISTED = 8

export type ReopenAnswer = { proceed: false } | { proceed: true; reopen: boolean; remember: boolean }

/** The stored setting comes from a file on disk, so anything unknown means "ask". */
export function normalizeReopenMode(raw: unknown): ReopenMode {
  return REOPEN_MODES.includes(raw as ReopenMode) ? (raw as ReopenMode) : 'ask'
}

/**
 * @param mode the user's standing choice
 * @param reopenNext the answer given when MDView last closed
 */
export function shouldRestore(mode: ReopenMode, reopenNext: boolean): boolean {
  if (mode === 'always') return true
  if (mode === 'never') return false
  return reopenNext
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() || path
}

export function reopenQuestion(paths: readonly string[]): { message: string; detail: string } {
  const names = paths.map(fileName)
  const message =
    names.length === 1
      ? `Reopen ${names[0]} next time you start MDView?`
      : `Reopen these ${names.length} files next time you start MDView?`
  const listed = names.length > 1 ? names.slice(0, MAX_LISTED) : []
  const more = names.length > MAX_LISTED ? [`…and ${names.length - MAX_LISTED} more`] : []
  const hint = 'You can change this later in File › Reopen Files at Startup.'
  const detail = [...listed, ...more, ...(listed.length > 0 ? [''] : []), hint].join('\n')
  return { message, detail }
}

/**
 * @param response index of the button pressed (Esc gives the cancel index)
 * @param remember whether "Don't ask again" was ticked
 */
export function readReopenAnswer(response: number, remember: boolean): ReopenAnswer {
  if (response === 0) return { proceed: true, reopen: true, remember }
  if (response === 1) return { proceed: true, reopen: false, remember }
  return { proceed: false }
}
