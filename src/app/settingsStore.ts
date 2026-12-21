import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FACES, type FaceLetter } from '../core/cube/facelets'
import { AUTO_LANGUAGE } from '../locales'
import { FACE_COLOR_HEX } from '../shared/faceColors'

export type Theme = 'light' | 'dark' | 'system'
export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'veryFast'
export type CubeDisplayMode = 'colors' | 'patterns' | 'numbers' | 'words' | 'drawings' | 'images'
export type FacePattern = 'stripes' | 'dots' | 'checkerboard' | 'crosshatch' | 'hearts' | 'diamonds'
  | 'houndstooth' | 'plaid' | 'paisley' | 'botanical' | 'chevron' | 'damask' | 'greekKey'

export interface CubeAppearance {
  mode: CubeDisplayMode
  faceColors: Record<FaceLetter, string>
  faceColorNames: Record<FaceLetter, string | null>
  facePatterns: Record<FaceLetter, FacePattern>
  patternColors: Record<FaceLetter, string>
  faceLabels: Record<FaceLetter, string>
  faceDrawings: Record<FaceLetter, string | null>
  faceImages: Record<FaceLetter, string | null>
  faceDrawingNames: Record<FaceLetter, string | null>
  faceImageNames: Record<FaceLetter, string | null>
}

export const FACE_NUMBERS: Record<FaceLetter, number> = {
  U: 1,
  R: 2,
  F: 3,
  D: 4,
  L: 5,
  B: 6,
}

export const FACE_PATTERNS: readonly FacePattern[] = [
  'stripes',
  'dots',
  'checkerboard',
  'crosshatch',
  'hearts',
  'diamonds',
  'houndstooth',
  'plaid',
  'paisley',
  'botanical',
  'chevron',
  'damask',
  'greekKey',
]

export function assignFacePattern(
  patterns: Record<FaceLetter, FacePattern>,
  face: FaceLetter,
  pattern: FacePattern,
): Record<FaceLetter, FacePattern> {
  const otherFace = FACES.find((candidate) => candidate !== face && patterns[candidate] === pattern)
  return otherFace
    ? { ...patterns, [face]: pattern, [otherFace]: patterns[face] }
    : { ...patterns, [face]: pattern }
}

export const DEFAULT_CUBE_APPEARANCE: CubeAppearance = {
  mode: 'colors',
  faceColors: { ...FACE_COLOR_HEX },
  faceColorNames: { U: null, R: null, F: null, D: null, L: null, B: null },
  facePatterns: {
    U: 'stripes',
    R: 'dots',
    F: 'checkerboard',
    D: 'crosshatch',
    L: 'hearts',
    B: 'diamonds',
  },
  patternColors: {
    U: '#111111',
    R: '#ffffff',
    F: '#111111',
    D: '#111111',
    L: '#111111',
    B: '#ffffff',
  },
  faceLabels: {
    U: 'Top',
    R: 'Right',
    F: 'Front',
    D: 'Bottom',
    L: 'Left',
    B: 'Back',
  },
  faceDrawings: { U: null, R: null, F: null, D: null, L: null, B: null },
  faceImages: { U: null, R: null, F: null, D: null, L: null, B: null },
  faceDrawingNames: { U: null, R: null, F: null, D: null, L: null, B: null },
  faceImageNames: { U: null, R: null, F: null, D: null, L: null, B: null },
}

const EMPTY_FACE_RECORD = (): Record<FaceLetter, string | null> => ({
  U: null,
  R: null,
  F: null,
  D: null,
  L: null,
  B: null,
})

export const ANIMATION_MS: Record<AnimationSpeed, number> = {
  slow: 800,
  normal: 400,
  fast: 150,
  veryFast: 33,
}

/** A fresh, unshared copy of the default appearance, safe to store in state. */
export function createDefaultCubeAppearance(): CubeAppearance {
  return {
    mode: DEFAULT_CUBE_APPEARANCE.mode,
    faceColors: { ...DEFAULT_CUBE_APPEARANCE.faceColors },
    faceColorNames: EMPTY_FACE_RECORD(),
    facePatterns: { ...DEFAULT_CUBE_APPEARANCE.facePatterns },
    patternColors: { ...DEFAULT_CUBE_APPEARANCE.patternColors },
    faceLabels: { ...DEFAULT_CUBE_APPEARANCE.faceLabels },
    faceDrawings: EMPTY_FACE_RECORD(),
    faceImages: EMPTY_FACE_RECORD(),
    faceDrawingNames: EMPTY_FACE_RECORD(),
    faceImageNames: EMPTY_FACE_RECORD(),
  }
}

const sameFaceRecord = <T>(a: Record<FaceLetter, T>, b: Record<FaceLetter, T>) =>
  FACES.every((face) => a[face] === b[face])

export function isDefaultCubeAppearance(appearance: CubeAppearance): boolean {
  const defaults = DEFAULT_CUBE_APPEARANCE
  return appearance.mode === defaults.mode
    && sameFaceRecord(appearance.faceColors, defaults.faceColors)
    && sameFaceRecord(appearance.faceColorNames, defaults.faceColorNames)
    && sameFaceRecord(appearance.facePatterns, defaults.facePatterns)
    && sameFaceRecord(appearance.patternColors, defaults.patternColors)
    && sameFaceRecord(appearance.faceLabels, defaults.faceLabels)
    && sameFaceRecord(appearance.faceDrawings, defaults.faceDrawings)
    && sameFaceRecord(appearance.faceImages, defaults.faceImages)
    && sameFaceRecord(appearance.faceDrawingNames, defaults.faceDrawingNames)
    && sameFaceRecord(appearance.faceImageNames, defaults.faceImageNames)
}

interface SettingsState {
  theme: Theme
  animationSpeed: AnimationSpeed
  /** A language code from LANGUAGES, or AUTO_LANGUAGE to follow the browser. */
  language: string
  codeFeatureEnabled: boolean
  cubeAppearance: CubeAppearance
  setTheme: (theme: Theme) => void
  setAnimationSpeed: (speed: AnimationSpeed) => void
  setLanguage: (language: string) => void
  setCodeFeatureEnabled: (enabled: boolean) => void
  setCubeAppearance: (appearance: CubeAppearance) => void
  /** Restores the default cube display and removes it from persisted storage. */
  resetCubeAppearance: () => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      animationSpeed: 'normal',
      language: AUTO_LANGUAGE,
      codeFeatureEnabled: false,
      cubeAppearance: createDefaultCubeAppearance(),
      setTheme: (theme) => set({ theme }),
      setAnimationSpeed: (animationSpeed) => set({ animationSpeed }),
      setLanguage: (language) => set({ language }),
      setCodeFeatureEnabled: (codeFeatureEnabled) => set({ codeFeatureEnabled }),
      setCubeAppearance: (cubeAppearance) => set({ cubeAppearance }),
      resetCubeAppearance: () => set({ cubeAppearance: createDefaultCubeAppearance() }),
    }),
    {
      name: 'cubecraft-settings',
      merge: (persisted, current) => {
        const saved = persisted as Partial<SettingsState> | undefined
        const appearance = saved?.cubeAppearance
        const defaults = createDefaultCubeAppearance()
        return {
          ...current,
          ...saved,
          cubeAppearance: appearance ? {
            ...defaults,
            ...appearance,
            faceColorNames: { ...defaults.faceColorNames, ...appearance.faceColorNames },
            faceDrawingNames: { ...defaults.faceDrawingNames, ...appearance.faceDrawingNames },
            faceImageNames: { ...defaults.faceImageNames, ...appearance.faceImageNames },
          } : defaults,
        }
      },
      // Default appearance is never written, so a reset also erases custom colours, words,
      // drawings and images from storage; rehydration then keeps the in-memory defaults.
      partialize: ({ cubeAppearance, ...rest }) =>
        isDefaultCubeAppearance(cubeAppearance) ? rest : { ...rest, cubeAppearance },
    },
  ),
)
