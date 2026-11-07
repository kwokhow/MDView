import { describe, expect, it } from 'vitest'
import { DEFAULT_WINDOW_SIZE, placeWindow } from './window-bounds'

const PRIMARY = { x: 0, y: 0, width: 1920, height: 1040 }
const LEFT_SCREEN = { x: -3840, y: 0, width: 3840, height: 2112 }
const BOTH = [LEFT_SCREEN, PRIMARY]

describe('placeWindow', () => {
  describe('keeps a window the user can reach', () => {
    it('on the primary screen', () => {
      const saved = { x: 100, y: 80, width: 1280, height: 820 }
      expect(placeWindow(saved, BOTH, PRIMARY)).toEqual(saved)
    })

    it('on a connected screen left of the primary, at negative coordinates', () => {
      const saved = { x: -3000, y: 200, width: 1280, height: 820 }
      expect(placeWindow(saved, BOTH, PRIMARY)).toEqual(saved)
    })

    it('straddling two screens', () => {
      const saved = { x: -600, y: 100, width: 1280, height: 820 }
      expect(placeWindow(saved, BOTH, PRIMARY)).toEqual(saved)
    })

    it('hanging off the right edge with enough title bar left to drag', () => {
      const saved = { x: 1700, y: 100, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(saved)
    })

    it('snapped to the top, where Windows puts the frame slightly above the screen', () => {
      const saved = { x: -7, y: -7, width: 974, height: 1054 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(saved)
    })

    it('larger than its screen, keeping the size the user chose', () => {
      const saved = { x: 0, y: 0, width: 2500, height: 1400 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(saved)
    })
  })

  describe('moves a window the user cannot reach to the middle of the primary screen', () => {
    const CENTRED = { x: 320, y: 110, width: 1280, height: 820 }

    it('when the screen it was on is no longer connected', () => {
      const saved = { x: -3000, y: 200, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(CENTRED)
    })

    it('when only a sliver of the title bar is on screen', () => {
      const saved = { x: 1900, y: 100, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(CENTRED)
    })

    it('when the body is on screen but the title bar is above it', () => {
      const saved = { x: 100, y: -200, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(CENTRED)
    })

    it('when the title bar is hidden behind the taskbar', () => {
      const saved = { x: 100, y: 1045, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(CENTRED)
    })

    it('on first launch, when no position has been saved', () => {
      expect(placeWindow({ width: 1280, height: 820 }, BOTH, PRIMARY)).toEqual(CENTRED)
    })

    it('allowing for a taskbar along the top or left of the primary screen', () => {
      const workArea = { x: 60, y: 40, width: 1860, height: 1040 }
      const saved = { x: -3000, y: 200, width: 1280, height: 820 }
      expect(placeWindow(saved, [workArea], workArea)).toEqual({ x: 350, y: 150, width: 1280, height: 820 })
    })
  })

  it('moves a window that only reaches the screen by being wider than it, since opening shrinks it away', () => {
    const spannedTwoScreens = { x: -3000, y: 100, width: 5000, height: 820 }
    expect(placeWindow(spannedTwoScreens, [PRIMARY], PRIMARY)).toEqual({ x: 0, y: 110, width: 1920, height: 820 })
  })

  it('keeps a window spanning two screens while both are connected', () => {
    const spanning = { x: -3000, y: 100, width: 5000, height: 820 }
    expect(placeWindow(spanning, BOTH, PRIMARY)).toEqual(spanning)
  })

  it('shrinks a moved window that would not fit on the primary screen', () => {
    const saved = { x: -3000, y: 0, width: 3000, height: 2000 }
    expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(PRIMARY)
  })

  describe('treats a damaged settings file as no saved position', () => {
    const CENTRED_DEFAULT = {
      x: (PRIMARY.width - DEFAULT_WINDOW_SIZE.width) / 2,
      y: (PRIMARY.height - DEFAULT_WINDOW_SIZE.height) / 2,
      ...DEFAULT_WINDOW_SIZE
    }

    it.each([
      ['not an object', 'oops'],
      ['missing', undefined],
      ['null', null],
      ['a text size', { x: 10, y: 10, width: 'wide', height: 820 }],
      ['a zero size', { x: 10, y: 10, width: 0, height: 0 }],
      ['a negative size', { x: 10, y: 10, width: -5, height: -5 }],
      ['an infinite size', { x: 10, y: 10, width: Infinity, height: 820 }],
      ['an impossibly wide size', { x: 10, y: 10, width: 1e10, height: 820 }],
      ['an impossibly tall size', { x: 10, y: 10, width: 1280, height: 40000 }]
    ])('%s', (_label, saved) => {
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual(CENTRED_DEFAULT)
    })

    it('keeps a good size when only the position is damaged', () => {
      const saved = { x: 'left', y: Number.NaN, width: 1280, height: 820 }
      expect(placeWindow(saved, [PRIMARY], PRIMARY)).toEqual({ x: 320, y: 110, width: 1280, height: 820 })
    })
  })

  it('always returns whole pixels', () => {
    const placed = placeWindow({ width: 1281, height: 821 }, [PRIMARY], PRIMARY)
    expect(Number.isInteger(placed.x)).toBe(true)
    expect(Number.isInteger(placed.y)).toBe(true)
  })
})
