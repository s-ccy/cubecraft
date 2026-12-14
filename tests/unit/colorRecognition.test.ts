import { afterEach, describe, expect, it, vi } from 'vitest'
import { FACES, SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { recognizeFaceScans, sampleFaceGrid, type CapturedFaces, type RgbColor } from '../../src/features/solver/camera/colorRecognition'

afterEach(() => vi.unstubAllGlobals())

const COLORS: Record<(typeof FACES)[number], RgbColor> = {
  U: { r: 255, g: 255, b: 255 },
  R: { r: 196, g: 30, b: 58 },
  F: { r: 0, g: 158, b: 96 },
  D: { r: 255, g: 213, b: 0 },
  L: { r: 255, g: 88, b: 0 },
  B: { r: 0, g: 81, b: 186 },
}

describe('camera colour recognition', () => {
  it('samples the same inset square shown by the alignment overlay', () => {
    const drawImage = vi.fn()
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: () => ({
          drawImage,
          getImageData: () => ({ data: new Uint8ClampedArray(300 * 300 * 4).fill(255) }),
        }),
      }),
    })
    const video = { videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement

    const scan = sampleFaceGrid(video)

    expect(drawImage).toHaveBeenCalledWith(
      video, expect.closeTo(323.2), expect.closeTo(43.2), expect.closeTo(633.6), expect.closeTo(633.6),
      0, 0, 300, 300,
    )
    expect(scan.samples).toHaveLength(9)
  })

  it('uses each scanned centre as the reference for classifying the stickers', () => {
    const scans = Object.fromEntries(
      FACES.map((face) => [face, { samples: Array<RgbColor>(9).fill(COLORS[face]), averageLuminance: 130 }]),
    ) as CapturedFaces
    scans.U.samples[0] = COLORS.R

    const result = recognizeFaceScans(scans)

    expect(result.facelets).toHaveLength(54)
    expect(result.facelets[0]).toBe('R')
    expect(result.facelets[4]).toBe('U')
    expect(result.facelets).toBe('R' + SOLVED_FACELETS.slice(1))
  })

  it('flags scans with poor lighting for user review', () => {
    const scans = Object.fromEntries(
      FACES.map((face) => [face, { samples: Array<RgbColor>(9).fill(COLORS[face]), averageLuminance: 130 }]),
    ) as CapturedFaces
    scans.B.averageLuminance = 20

    expect(recognizeFaceScans(scans).poorLightingFaces).toEqual(['B'])
  })
})
