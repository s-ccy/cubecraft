import type { FacePattern } from '../app/settingsStore'

const LEGACY_PATTERNS: readonly FacePattern[] = ['stripes', 'dots', 'checkerboard', 'crosshatch', 'hearts', 'diamonds']

export function isNewPattern(pattern: FacePattern): boolean {
  return !LEGACY_PATTERNS.includes(pattern)
}

/** Repeating two-colour artwork; the transparent background is supplied by the face. */
export function patternSource(pattern: FacePattern, color: string): string {
  const ink = /^#[\da-f]{6}$/i.test(color) ? color : '#111111'
  const content: Record<FacePattern, string> = {
    stripes: `<path d="M-8 8L8-8M0 16L16 0M8 24L24 8M16 32L32 16M24 40L40 24" fill="none" stroke="${ink}" stroke-width="4"/>`,
    dots: `<circle cx="8" cy="8" r="3" fill="${ink}"/><circle cx="24" cy="24" r="3" fill="${ink}"/>`,
    checkerboard: `<rect width="8" height="8" fill="${ink}"/><rect x="8" y="8" width="8" height="8" fill="${ink}"/>`,
    crosshatch: `<path d="M0 0L32 32M32 0L0 32M16-16L48 16M-16 16L16 48" fill="none" stroke="${ink}" stroke-width="2"/>`,
    hearts: `<path d="M8 15C2 11 2 7 5 6C7 5 8 7 8 8C8 7 10 5 12 6C15 7 14 11 8 15Z" fill="${ink}"/>`,
    diamonds: `<path d="M8 2L14 8L8 14L2 8Z" fill="none" stroke="${ink}" stroke-width="2"/>`,
    houndstooth: `<path d="M0 0h8v4h4v4H8v4H4v4H0v-4h-4V8h4V4h4V0zm16 16h8v4h4v4h-4v4h-4v4h-4v-4h-4v-4h4v-4h4v-4z" fill="${ink}"/>`,
    plaid: `<path d="M0 5h32v6H0zM5 0h6v32H5z" fill="${ink}" opacity=".55"/><path d="M0 22h32M22 0v32" stroke="${ink}" stroke-width="3"/>`,
    paisley: `<path d="M16 3C10 8 6 13 6 20a9 9 0 0 0 18 0c0-5-4-7-8-7-2 0-3 2-2 4 1 2 4 2 4 0M16 3c1 5 4 7 7 8" fill="none" stroke="${ink}" stroke-width="2.5"/><circle cx="16" cy="22" r="2" fill="${ink}"/>`,
    botanical: `<path d="M-2 30C8 30 9 18 17 16S24 7 34 3M5 26C1 20 3 17 4 16c5 1 7 4 6 8M13 18C9 13 10 9 11 8c5 1 8 4 7 8M20 14c0-5 3-8 8-8 1 5-2 8-7 9" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`,
    chevron: `<path d="M-8 8L0 0l8 8 8-8 8 8 8-8 8 8M-8 24L0 16l8 8 8-8 8 8 8-8 8 8" fill="none" stroke="${ink}" stroke-width="4"/>`,
    damask: `<path d="M16 2C14 8 8 8 8 13c0 3 3 4 5 2-4 5-8 5-9 10 5 1 9-1 12-6 3 5 7 7 12 6-1-5-5-5-9-10 2 2 5 1 5-2 0-5-6-5-8-11zm0 20v8" fill="none" stroke="${ink}" stroke-width="2"/>`,
    greekKey: `<path d="M0 4h28v24H4V12h16v8h-8v-4" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="miter"/>`,
  }
  const size = isNewPattern(pattern) ? 32 : 16
  const extent = size === 16 ? 32 : 128
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${extent}" height="${extent}"><defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${content[pattern]}</pattern></defs><rect width="${extent}" height="${extent}" fill="url(#p)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
