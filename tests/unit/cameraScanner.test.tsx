// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CameraScanner } from '../../src/features/solver/camera/CameraScanner'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('../../src/features/solver/camera/colorRecognition', () => ({
  sampleFaceGrid: vi.fn(() => ({
    samples: Array.from({ length: 9 }, () => ({ r: 0, g: 0, b: 0 })),
    averageLuminance: 100,
  })),
  recognizeFaceScans: vi.fn(() => ({
    facelets: 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    uncertainFacelets: [],
    poorLightingFaces: [],
  })),
}))

const solvedFacelets = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'
let originalMediaDevices: PropertyDescriptor | undefined
let mediaDevices: {
  enumerateDevices: ReturnType<typeof vi.fn>
  getUserMedia: ReturnType<typeof vi.fn>
}
let stopTrack: ReturnType<typeof vi.fn>

function installMediaDevices(getUserMedia: ReturnType<typeof vi.fn>) {
  mediaDevices = {
    enumerateDevices: vi.fn().mockResolvedValue([
      { deviceId: 'camera-1', kind: 'videoinput', label: 'Camera' },
    ]),
    getUserMedia,
  }
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: mediaDevices,
  })
}

beforeEach(() => {
  originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  stopTrack = vi.fn()
  const track = {
    stop: stopTrack,
    getSettings: () => ({ deviceId: 'camera-1' }),
    addEventListener: vi.fn(),
  }
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  }
  installMediaDevices(vi.fn().mockResolvedValue(stream))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  if (originalMediaDevices) {
    Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices)
  } else {
    Reflect.deleteProperty(navigator, 'mediaDevices')
  }
})

describe('camera scanner', () => {
  it.each([
    ['U', 'B', 'R', 'F', 'L'],
    ['R', 'U', 'B', 'D', 'F'],
    ['F', 'U', 'R', 'D', 'L'],
    ['D', 'F', 'R', 'B', 'L'],
    ['L', 'U', 'F', 'D', 'B'],
    ['B', 'U', 'L', 'D', 'R'],
  ])('shows the capture orientation for %s when the selected face changes', (face, top, right, bottom, left) => {
    const { container } = render(<CameraScanner onClose={vi.fn()} onConfirm={vi.fn()} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'solver.camera.faceToScan' }), {
      target: { value: face },
    })

    expect(screen.getByText(`solver.camera.guide.rotations.${face}`)).toBeTruthy()
    expect(container.querySelector('.camera-guide-face')?.textContent).toBe(face)
    for (const [edge, neighbour] of Object.entries({ top, right, bottom, left })) {
      expect(container.querySelector(`.camera-edge-${edge} strong`)?.textContent)
        .toBe(`${neighbour} · solver.faces.${neighbour}`)
    }
    expect(screen.getByText('solver.camera.guide.tips.light')).toBeTruthy()
    expect(screen.getByText('solver.camera.guide.tips.glare')).toBeTruthy()
    expect(screen.getByText('solver.camera.guide.tips.flash')).toBeTruthy()
    expect(mediaDevices.getUserMedia).not.toHaveBeenCalled()
  })

  it('updates the orientation instructions when capture advances to the next face', async () => {
    render(<CameraScanner onClose={vi.fn()} onConfirm={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.start' }))
    const capture = await screen.findByRole('button', { name: 'solver.camera.captureFace' })

    fireEvent.click(capture)

    expect(screen.getByText('solver.camera.guide.rotations.R')).toBeTruthy()
    expect(screen.queryByText('solver.camera.guide.rotations.U')).toBeNull()
  })

  it('stops the camera after the user confirms the corrected state', async () => {
    const onConfirm = vi.fn()
    render(<CameraScanner onClose={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.start' }))
    await waitFor(() => expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce())

    for (let face = 0; face < 6; face++) {
      fireEvent.click(screen.getByRole('button', { name: 'solver.camera.captureFace' }))
    }

    fireEvent.click(await screen.findByRole('button', { name: 'solver.camera.useState' }))

    expect(onConfirm).toHaveBeenCalledWith(solvedFacelets)
    expect(stopTrack).toHaveBeenCalledOnce()
  })

  it('stops the camera when the scanner is closed', async () => {
    const onClose = vi.fn()
    render(<CameraScanner onClose={onClose} onConfirm={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.start' }))
    await waitFor(() => expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce())
    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.close' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(stopTrack).toHaveBeenCalledOnce()
  })

  it('clears all face captures when the user chooses to rescan', async () => {
    render(<CameraScanner onClose={vi.fn()} onConfirm={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.start' }))
    await waitFor(() => expect(mediaDevices.getUserMedia).toHaveBeenCalledOnce())
    for (let face = 0; face < 6; face++) {
      fireEvent.click(screen.getByRole('button', { name: 'solver.camera.captureFace' }))
    }

    fireEvent.click(await screen.findByRole('button', { name: 'solver.camera.rescan' }))

    expect(screen.getByLabelText('solver.camera.progressLabel').querySelectorAll('.scanned')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'solver.camera.captureFace' })).toBeTruthy()
  })

  it('shows a clear message when camera permission is denied', async () => {
    const permissionError = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
    installMediaDevices(vi.fn().mockRejectedValue(permissionError))
    render(<CameraScanner onClose={vi.fn()} onConfirm={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'solver.camera.start' }))

    expect((await screen.findByRole('alert')).textContent).toContain('solver.camera.errors.permission')
  })
})
