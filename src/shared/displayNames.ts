import type { CubeAppearance } from '../app/settingsStore'
import { FACE_NUMBERS } from '../app/settingsStore'
import { FACES, type FaceLetter } from '../core/cube/facelets'

type Translate = (key: string, options: { color?: string }) => string

const colors: Record<string, readonly string[]> = {
  en: ['Red', 'Orange', 'Yellow', 'Green', 'Cyan', 'Blue', 'Purple', 'Pink', 'White', 'Grey', 'Black'],
  de: ['Rot', 'Orange', 'Gelb', 'Grün', 'Türkis', 'Blau', 'Violett', 'Rosa', 'Weiß', 'Grau', 'Schwarz'],
  es: ['Rojo', 'Naranja', 'Amarillo', 'Verde', 'Cian', 'Azul', 'Morado', 'Rosa', 'Blanco', 'Gris', 'Negro'],
  fr: ['Rouge', 'Orange', 'Jaune', 'Vert', 'Cyan', 'Bleu', 'Violet', 'Rose', 'Blanc', 'Gris', 'Noir'],
  ar: ['أحمر', 'برتقالي', 'أصفر', 'أخضر', 'سماوي', 'أزرق', 'بنفسجي', 'وردي', 'أبيض', 'رمادي', 'أسود'],
  ja: ['赤', 'オレンジ', '黄', '緑', 'シアン', '青', '紫', 'ピンク', '白', '灰色', '黒'],
  ko: ['빨강', '주황', '노랑', '초록', '청록', '파랑', '보라', '분홍', '흰색', '회색', '검정'],
  ru: ['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Голубой', 'Синий', 'Фиолетовый', 'Розовый', 'Белый', 'Серый', 'Чёрный'],
  'zh-CN': ['红色', '橙色', '黄色', '绿色', '青色', '蓝色', '紫色', '粉色', '白色', '灰色', '黑色'],
  'zh-TW': ['紅色', '橙色', '黃色', '綠色', '青色', '藍色', '紫色', '粉色', '白色', '灰色', '黑色'],
}

function colorCategory(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta < 0.1) return max > 0.85 ? 8 : max < 0.2 ? 10 : 9
  let hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  hue = (hue * 60 + 360) % 360
  if (hue < 15 || hue >= 345) return 0
  if (hue < 45) return 1
  if (hue < 70) return 2
  if (hue < 165) return 3
  if (hue < 195) return 4
  if (hue < 255) return 5
  if (hue < 300) return 6
  return 7
}

export function autoColorName(face: FaceLetter, appearance: CubeAppearance, t: Translate, language = 'en'): string {
  const hex = appearance.faceColors[face]
  const category = colorCategory(hex)
  const name = (colors[language] ?? colors.en)[category]
  const peers = FACES.filter((other) => colorCategory(appearance.faceColors[other]) === category)
  if (peers.length === 1) return name

  const lightness = (color: string) => {
    const channels = [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16))
    return Math.max(...channels) + Math.min(...channels)
  }
  const values = [...new Set(peers.map((other) => lightness(appearance.faceColors[other])))].sort((a, b) => a - b)
  const shade = (color: string) => {
    const index = values.indexOf(lightness(color))
    return values.length === 1 ? 'medium' : index === 0 ? 'dark' : index === values.length - 1 ? 'bright' : 'medium'
  }
  const currentShade = shade(hex)
  const sameShade = peers.filter((other) => shade(appearance.faceColors[other]) === currentShade)
  const label = t(`settings.cubeDisplay.colorNames.${currentShade}`, { color: name })
  if (sameShade.length === 1) return label
  const sameHex = sameShade.filter((other) => appearance.faceColors[other].toLowerCase() === hex.toLowerCase())
  return sameHex.length > 1
    ? `${label} (${hex.toUpperCase()}, ${t(`solver.faces.${face}`, {})})`
    : `${label} (${hex.toUpperCase()})`
}

/** Names describe the paint identity, not its current position on the cube. */
export function displayName(face: FaceLetter, appearance: CubeAppearance, t: Translate, language = 'en'): string {
  switch (appearance.mode) {
    case 'colors': return appearance.faceColorNames[face] ?? autoColorName(face, appearance, t, language)
    case 'patterns': return t(`settings.cubeDisplay.patterns.${appearance.facePatterns[face]}`, {})
    case 'numbers': return String(FACE_NUMBERS[face])
    case 'words': return appearance.faceLabels[face]
    case 'drawings': return appearance.faceDrawingNames[face] ?? t(`settings.cubeDisplay.artworkDefaults.${face}`, {})
    case 'images': return appearance.faceImageNames[face] ?? t(`settings.cubeDisplay.artworkDefaults.${face}`, {})
  }
}
