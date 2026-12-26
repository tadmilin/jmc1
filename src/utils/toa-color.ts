// TOA Color World and Color World Expert, https://www.toagroup.com/color-search
// Use the RGB detail values. Some repeated swatches in Greys have a different display HEX.
import palette from '@/content/toa-colors.json'

export type RGB = [number, number, number]
type Lab = [number, number, number]
export type Deck = 'all' | 'world' | 'expert'
export const decks = { all: 'ทั้งสองพัดสี', world: 'Color World', expert: 'Color World Expert' }

const linear = (byte: number) => {
  const c = byte / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const toByte = (c: number) =>
  Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))

export function hexOf(rgb: RGB) {
  return (
    '#' +
    rgb
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

export function rgbOf(hex: string): RGB {
  const n = parseInt(hex, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// sRGB → XYZ → CIELAB, with the same D65 reference for the photo and the fan deck.
function lab(rgb: RGB): Lab {
  const r = linear(rgb[0]),
    g = linear(rgb[1]),
    b = linear(rgb[2])
  const f = (v: number) => (v > 216 / 24389 ? Math.cbrt(v) : ((24389 / 27) * v + 16) / 116)
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047)
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b)
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

// CIEDE2000, kL = kC = kH = 1. Sharma, Wu & Dalal (2005), equations 1–22.
export function deltaE([l1, a1, b1]: Lab, [l2, a2, b2]: Lab) {
  const rad = Math.PI / 180
  const cFactor = (c: number) => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7))
  const g = (1 - cFactor((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2)) / 2
  const x1 = a1 * (1 + g),
    x2 = a2 * (1 + g)
  const c1 = Math.hypot(x1, b1),
    c2 = Math.hypot(x2, b2)
  const hue = (x: number, y: number) => (Math.atan2(y, x) / rad + 360) % 360
  const h1 = hue(x1, b1),
    h2 = hue(x2, b2)
  const neutral = c1 * c2 === 0
  const gap = h2 - h1
  const dh = neutral ? 0 : gap > 180 ? gap - 360 : gap < -180 ? gap + 360 : gap
  const sum = h1 + h2
  const h = neutral ? sum : (sum + (Math.abs(gap) <= 180 ? 0 : sum < 360 ? 360 : -360)) / 2
  const l = ((l1 + l2) / 2 - 50) ** 2
  const c = (c1 + c2) / 2
  const t =
    1 -
    0.17 * Math.cos((h - 30) * rad) +
    0.24 * Math.cos(2 * h * rad) +
    0.32 * Math.cos((3 * h + 6) * rad) -
    0.2 * Math.cos((4 * h - 63) * rad)
  const dl = (l2 - l1) / (1 + (0.015 * l) / Math.sqrt(20 + l))
  const dc = (c2 - c1) / (1 + 0.045 * c)
  const dH = (2 * Math.sqrt(c1 * c2) * Math.sin((dh * rad) / 2)) / (1 + 0.015 * c * t)
  const rotation = -2 * cFactor(c) * Math.sin(60 * rad * Math.exp(-(((h - 275) / 25) ** 2)))
  return Math.sqrt(dl ** 2 + dc ** 2 + dH ** 2 + rotation * dc * dH)
}

const colors = Object.entries(palette).map(([code, hex]) => ({
  code,
  hex: '#' + hex.toUpperCase(),
  lab: lab(rgbOf(hex)),
  deck: code.length === 4 ? ('world' as const) : ('expert' as const),
}))
export const totalColors = colors.length
const byCode = new Map(colors.map((c) => [c.code, c]))
export function findCode(input: string) {
  const code = input
    .trim()
    .toUpperCase()
    .replace(/^TOA[ -]*/, '')
    .replace(/^([A-Z])[ -]+(?=\d{4}$)/, '$1')
  return byCode.get(code)
}

export function labelCodes(text: string) {
  const words =
    text
      .toUpperCase()
      .replace(/\b([A-Z])[ -]+(?=\d{4}\b)/g, '$1')
      .match(/[A-Z0-9]+/g) ?? []
  return [
    ...new Set(words.map((word) => findCode(word)?.code).filter((code): code is string => !!code)),
  ]
}

export function closestColors(rgb: RGB, deck: Deck) {
  const target = lab(rgb)
  return colors
    .filter((c) => deck === 'all' || c.deck === deck)
    .map((c) => ({ ...c, distance: deltaE(target, c.lab) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
}

// Median channels ignore isolated glare and noise. Reject mixed areas instead of averaging two surfaces.
export function samplePatch(pixels: Uint8ClampedArray) {
  const red: number[] = [],
    green: number[] = [],
    blue: number[] = []
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3]! < 250) continue
    red.push(pixels[i]!)
    green.push(pixels[i + 1]!)
    blue.push(pixels[i + 2]!)
  }
  if (red.length < 9 || red.length * 4 < pixels.length * 0.8)
    return 'เลือกส่วนทึบของภาพที่เห็นผิวสีชัดเจน'
  const median = (arr: number[]) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)]!
  const rgb: RGB = [median(red), median(green), median(blue)]
  if (Math.max(...rgb) < 24 || Math.min(...rgb) > 248)
    return 'จุดนี้มืดหรือสว่างเกินไป ลองถ่ายใหม่ในแสงธรรมชาติที่ไม่ส่องตรง'
  const center = lab(rgb)
  let consistent = 0
  for (let i = 0; i < red.length; i++) {
    const [l, a, b] = lab([red[i]!, green[i]!, blue[i]!])
    if (Math.hypot(l - center[0], a - center[1], b - center[2]) <= 7) consistent++
  }
  if (consistent < 0.75 * red.length)
    return 'จุดนี้มีหลายสีหรือเงาซ้อน ลองเลือกกลางผนังที่สีสม่ำเสมอ'
  return rgb
}

// Neutral reference under the same light. Preserve luminance, never infer exposure.
export function whiteBalance(sample: RGB, gray: RGB) {
  const min = Math.min(...gray),
    max = Math.max(...gray)
  if (min < 55 || max >= 250 || max / min > 1.4)
    return 'เลือกกระดาษขาวหรือแผ่นเทากลางที่ไม่มืดหรือสะท้อนแสง'
  const ref = gray.map(linear)
  const y = ref[0]! * 0.2126729 + ref[1]! * 0.7151522 + ref[2]! * 0.072175
  const corrected = sample.map((c, i) => toByte((linear(c) * y) / ref[i]!))
  if (Math.max(...corrected) > 255) return 'ปรับแสงแล้วสีล้นช่วง ลองเปลี่ยนจุดอ้างอิงหรือถ่ายใหม่'
  return corrected as RGB
}
