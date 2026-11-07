/**
 * Decides where the main window opens. The saved position can point at a screen
 * that has since gone: a monitor unplugged, or a remote desktop session with
 * fewer screens. Opening there leaves a running app the user cannot see or reach.
 *
 * Pure so it can be tested without Electron; the caller supplies the screens.
 */

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

type Size = Pick<Rect, 'width' | 'height'>
type Position = Pick<Rect, 'x' | 'y'>

export const DEFAULT_WINDOW_SIZE: Readonly<Size> = { width: 1280, height: 820 }

/** The strip of the window that must be on screen, since that is what drags it. */
const TITLE_BAR_HEIGHT = 32
/** A smaller visible piece of title bar than this is too hard to find and drag. */
const MIN_GRAB_WIDTH = 120
const MIN_GRAB_HEIGHT = 16
/** Windows keeps window coordinates in 16 bits, so a larger size can only be damage. */
const MAX_WINDOW_DIMENSION = 32767

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isValidDimension(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0 && value <= MAX_WINDOW_DIMENSION
}

/** The saved values come from a file on disk, so none of them are trusted. */
function readSaved(saved: unknown): { size: Size; position: Position | null } {
  const raw = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof Rect, unknown>>
  if (!isValidDimension(raw.width) || !isValidDimension(raw.height)) {
    return { size: DEFAULT_WINDOW_SIZE, position: null }
  }
  const size = { width: Math.round(raw.width), height: Math.round(raw.height) }
  if (!isFiniteNumber(raw.x) || !isFiniteNumber(raw.y)) return { size, position: null }
  return { size, position: { x: Math.round(raw.x), y: Math.round(raw.y) } }
}

/** Length of the overlap between two ranges; zero or less when they do not touch. */
function overlap(startA: number, lengthA: number, startB: number, lengthB: number): number {
  return Math.min(startA + lengthA, startB + lengthB) - Math.max(startA, startB)
}

function canGrabTitleBar(position: Position, size: Size, screen: Rect): boolean {
  // Opening a window wider than its screen shrinks it from the right, so a title
  // bar that reaches this screen only by being too wide would not stay on it.
  const width = Math.min(size.width, screen.width)
  return (
    overlap(position.x, width, screen.x, screen.width) >= MIN_GRAB_WIDTH &&
    overlap(position.y, TITLE_BAR_HEIGHT, screen.y, screen.height) >= MIN_GRAB_HEIGHT
  )
}

function centredOn(screen: Rect, size: Size): Rect {
  const width = Math.min(size.width, screen.width)
  const height = Math.min(size.height, screen.height)
  return {
    x: screen.x + Math.round((screen.width - width) / 2),
    y: screen.y + Math.round((screen.height - height) / 2),
    width,
    height
  }
}

/**
 * Returns the saved bounds if the user could reach a window placed there, or
 * otherwise a window centred on the primary screen.
 *
 * @param saved the stored bounds, in whatever state the settings file left them
 * @param screens work areas (excluding the taskbar) of every connected screen
 * @param primary work area of the primary screen
 */
export function placeWindow(saved: unknown, screens: readonly Rect[], primary: Rect): Rect {
  const { size, position } = readSaved(saved)
  if (position && screens.some((screen) => canGrabTitleBar(position, size, screen))) {
    return { ...position, ...size }
  }
  return centredOn(primary, size)
}
