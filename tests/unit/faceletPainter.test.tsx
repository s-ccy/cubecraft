// @vitest-environment jsdom

import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DEFAULT_CUBE_APPEARANCE, useSettings, type CubeDisplayMode } from '../../src/app/settingsStore'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { FaceletPainter } from '../../src/features/solver/FaceletPainter'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useSettings.setState({ cubeAppearance: DEFAULT_CUBE_APPEARANCE })
})

describe('unspecified target stickers', () => {
  it('offers the extra brush only for end states and paints with keyboard clicks', () => {
    const onChange = vi.fn()
    const { container, rerender } = render(<FaceletPainter input={SOLVED_FACELETS} onChange={onChange} />)
    expect(screen.getAllByRole('radio')).toHaveLength(6)
    expect(screen.queryByRole('radio', { name: 'solver.endState.unspecified' })).toBeNull()

    rerender(<FaceletPainter input={SOLVED_FACELETS} onChange={onChange} allowUnspecified />)
    fireEvent.click(screen.getByRole('radio', { name: 'solver.endState.unspecified' }))
    fireEvent.click(container.querySelector('[data-sticker-index="4"]')!, { detail: 0 })

    expect(onChange).toHaveBeenCalledWith(SOLVED_FACELETS.slice(0, 4) + '?' + SOLVED_FACELETS.slice(5))
    rerender(<FaceletPainter input={SOLVED_FACELETS} onChange={onChange} />)
    fireEvent.click(container.querySelector('[data-sticker-index="9"]')!, { detail: 0 })
    expect(onChange).toHaveBeenLastCalledWith(SOLVED_FACELETS.slice(0, 9) + 'U' + SOLVED_FACELETS.slice(10))
  })

  it.each<CubeDisplayMode>(['colors', 'patterns', 'numbers', 'words', 'drawings', 'images'])(
    'shows a grey question mark in %s mode, including after a wildcard is swapped into start',
    (mode) => {
      useSettings.setState({ cubeAppearance: { ...DEFAULT_CUBE_APPEARANCE, mode } })
      const { container } = render(<FaceletPainter input={'?' + SOLVED_FACELETS.slice(1)} onChange={vi.fn()} />)
      const sticker = container.querySelector<HTMLButtonElement>('[data-sticker-index="0"]')!

      expect(sticker.textContent).toBe('?')
      expect(sticker.style.backgroundColor).toBe('rgb(128, 128, 128)')
      expect(sticker.style.backgroundImage).toBe('')
      expect(sticker.title).toBe('solver.endState.unspecified')
      expect(screen.getAllByRole('radio')).toHaveLength(6)
    },
  )

  it('supports dragging the unspecified brush across multiple stickers', () => {
    function TargetPainter() {
      const [input, setInput] = useState(SOLVED_FACELETS)
      return <FaceletPainter input={input} onChange={setInput} allowUnspecified />
    }
    const { container } = render(<TargetPainter />)
    const net = container.querySelector<HTMLDivElement>('.net')!
    net.setPointerCapture = vi.fn()
    net.hasPointerCapture = vi.fn(() => true)
    net.releasePointerCapture = vi.fn()
    const first = container.querySelector<HTMLButtonElement>('[data-sticker-index="0"]')!
    const second = container.querySelector<HTMLButtonElement>('[data-sticker-index="1"]')!
    vi.spyOn(second, 'getBoundingClientRect').mockReturnValue({
      x: 10, y: 10, left: 10, right: 20, top: 10, bottom: 20, width: 10, height: 10, toJSON: () => ({}),
    })
    function pointer(type: string) {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: 15, clientY: 15 })
      Object.defineProperty(event, 'pointerId', { value: 1 })
      return event
    }
    fireEvent.click(screen.getByRole('radio', { name: 'solver.endState.unspecified' }))
    fireEvent(first, pointer('pointerdown'))
    fireEvent(net, pointer('pointermove'))
    fireEvent(net, pointer('pointerup'))

    expect(first.textContent).toBe('?')
    expect(second.textContent).toBe('?')
    expect(net.releasePointerCapture).toHaveBeenCalledWith(1)
  })
})
