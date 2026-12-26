import { z } from 'zod'

const percent = z.number().min(0).max(100)
const cost = z.number().min(0).max(10_000_000)
const sunlight = z.number().min(0).max(12)
const climateSchema = z.object({
  lat: z.number().min(5.5).max(20.5),
  lng: z.number().min(97).max(106),
  months: z
    .array(z.object({ ghi: sunlight, dhi: sunlight }).refine((m) => m.dhi <= m.ghi))
    .length(12),
})

const maxPanels = 100
const span = z.number().min(0.5).max(50)
const displacement = z.number().min(-100).max(100)
export const neighborSchema = z.object({
  enabled: z.boolean(),
  x: displacement,
  z: displacement,
  w: span,
  d: span,
  h: span,
})
const defaultNeighbor = { enabled: false, x: 0, z: 9, w: 8, d: 6, h: 10 }

export const solarSchema = z.object({
  roofType: z.enum(['mono', 'gable', 'flat']).default('mono'),
  panelFace: z.enum(['both', 'front', 'back']).default('both'),
  count: z.number().int().min(0).max(maxPanels),
  tilt: z.number().min(0).max(35),
  landscape: z.number().int().min(0).max(1),
  offsetX: percent,
  offsetZ: percent,
  watts: z.number().int().min(50).max(800),
  sunHours: sunlight,
  climate: climateSchema.nullable(),
  loss: percent,
  shade: percent,
  neighbor: neighborSchema.default(defaultNeighbor),
  selfUse: percent,
  usage: z.number().min(0).max(100_000),
  buy: z.number().min(0).max(100),
  sell: z.number().min(0).max(100),
  price: cost,
  install: cost,
  maintenance: cost,
})
export type SolarSettings = z.infer<typeof solarSchema>

export const initialSolar: SolarSettings = {
  roofType: 'mono',
  panelFace: 'both',
  count: 8,
  tilt: 12,
  landscape: 0,
  offsetX: 50,
  offsetZ: 50,
  watts: 550,
  sunHours: 4.5,
  climate: null,
  loss: 18,
  shade: 5,
  neighbor: defaultNeighbor,
  selfUse: 65,
  usage: 400,
  buy: 4,
  sell: 0,
  price: 4500,
  install: 85000,
  maintenance: 1000,
}

const rad = Math.PI / 180
const { sin, cos } = Math

export function obstruction(s: SolarSettings) {
  const { enabled, ...block } = s.neighbor
  return enabled ? block : null
}

// NOAA General Solar Position Calculations, Thailand UTC+7. Local +Z looks out of the house.
export function sunVector(lat: number, lng: number, date: string, hour: number, bearing: number) {
  const year = Number(date.slice(0, 4))
  const start = Date.UTC(year, 0, 1)
  const days = (Date.UTC(year + 1, 0, 1) - start) / 86400000
  const day = (Date.parse(date) - start) / 86400000
  const g = ((2 * Math.PI) / days) * (day + (hour - 12) / 24)
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g))
  const dec =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g)
  const h = ((hour - 12) * 15 + eq / 4 + lng - 7 * 15) * rad
  const phi = lat * rad
  const east = -cos(dec) * sin(h)
  const north = cos(phi) * sin(dec) - sin(phi) * cos(dec) * cos(h)
  const y = sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(h)
  const b = bearing * rad
  return {
    x: north * sin(b) - east * cos(b),
    y,
    z: north * cos(b) + east * sin(b),
    altitude: Math.asin(y) / rad,
    azimuth: (Math.atan2(east, north) / rad + 360) % 360,
  }
}

export function roofGeometry(depth: number, s: SolarSettings) {
  const gable = s.roofType === 'gable'
  const tilt = s.roofType === 'flat' ? 0 : gable ? Math.max(5, s.tilt) : s.tilt
  const pitch = tilt * rad
  const projection = cos(pitch)
  const run = gable ? depth / 2 : depth
  const slope = Math.tan(pitch)
  // z is measured from the house centre, offset is perpendicular to the roof.
  const height = (z: number, offset = 0) =>
    0.19 + (depth / 2 - (gable ? Math.abs(z) : z)) * slope + offset / projection
  return { gable, tilt, pitch, projection, run, rise: run * slope, height }
}

export function layoutPanels(width: number, depth: number, solar: SolarSettings) {
  const { gable, run, projection, height } = roofGeometry(depth, solar)
  const w = solar.landscape ? 2.278 : 1.134
  const d = solar.landscape ? 1.134 : 2.278
  const along = run / projection
  const gap = 0.04
  const edge = 0.3
  const fit = (span: number, size: number) =>
    Math.max(0, Math.floor((span - 2 * edge + gap + 1e-9) / (size + gap)))
  const cols = fit(width, w)
  const both = gable && solar.panelFace === 'both'
  const capacity = Math.min(maxPanels, cols * fit(along, d) * (both ? 2 : 1))
  const count = Math.min(solar.count, capacity)
  const front = both ? Math.ceil(count / 2) : gable && solar.panelFace === 'back' ? 0 : count
  const origin = (span: number, size: number, n: number, offset: number) =>
    -span / 2 + edge + size / 2 + ((span - 2 * edge - n * (size + gap) + gap) * offset) / 100
  function place(face: 1 | -1, n: number) {
    if (!n) return []
    const left = origin(width, w, Math.min(n, cols), solar.offsetX)
    const back = origin(along, d, Math.ceil(n / cols), solar.offsetZ)
    return Array.from({ length: n }, (_, i) => {
      const x = left + (i % cols) * (w + gap)
      const z =
        face * ((gable ? depth / 4 : 0) + (back + Math.floor(i / cols) * (d + gap)) * projection)
      return { x, z, w, d, face, y: height(z, 0.203) }
    })
  }
  const panels = [...place(1, front), ...place(-1, count - front)]
  const cost = count ? solar.price * count + solar.install : 0
  return { capacity, panels, cost, roofArea: (width * depth) / projection }
}

const monthIds = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')
const coarse = (coord: number) => Number(coord.toFixed(2))
export function siteClimate(solar: SolarSettings, lat: number, lng: number) {
  const c = solar.climate
  return c && c.lat === coarse(lat) && c.lng === coarse(lng) ? c : null
}

export async function getClimate(lat: number, lng: number, signal: AbortSignal) {
  const point = { lat: coarse(lat), lng: coarse(lng) }
  const ghi = 'ALLSKY_SFC_SW_DWN'
  const dhi = 'ALLSKY_SFC_SW_DIFF'
  const params = new URLSearchParams({
    community: 'RE',
    format: 'JSON',
    parameters: [ghi, dhi].join(','),
    latitude: String(point.lat),
    longitude: String(point.lng),
  })
  const res = await fetch('https://power.larc.nasa.gov/api/temporal/climatology/point?' + params, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!res.ok) throw new Error('NASA POWER request failed')
  const data = await res.json()
  if ([ghi, dhi].some((k) => data.parameters[k].units !== 'kW-hr/m^2/day'))
    throw new Error('Unexpected irradiance units')
  const values = data.properties.parameter
  return climateSchema.parse({
    ...point,
    months: monthIds.map((m) => ({ ghi: values[ghi][m], dhi: values[dhi][m] })),
  })
}

type Point = { x: number; y: number; z: number }
// Clip the upward ray to each slab of the neighbouring building, ending at its roof.
function shaded(centers: Point[], sun: Point, block: NonNullable<ReturnType<typeof obstruction>>) {
  const ix = sun.x ? 1 / sun.x : 0
  const iz = sun.z ? 1 / sun.z : 0
  const rx = ix ? (block.w * Math.abs(ix)) / 2 : Infinity
  const rz = iz ? (block.d * Math.abs(iz)) / 2 : Infinity
  let hits = 0
  for (const panel of centers) {
    if (panel.y >= block.h) continue
    const dx = block.x - panel.x
    const dz = block.z - panel.z
    if ((!ix && Math.abs(dx) > block.w / 2) || (!iz && Math.abs(dz) > block.d / 2)) continue
    const entry = Math.max(0, dx * ix - rx, dz * iz - rz)
    const exit = Math.min((block.h - panel.y) / sun.y, dx * ix + rx, dz * iz + rz)
    if (entry <= exit) hits++
  }
  return hits / centers.length
}

// shortcut: Monthly GHI/DHI and hourly mid-month positions, use on-site hourly weather for engineering estimates.
export function estimateSolar(
  s: SolarSettings,
  width: number,
  depth: number,
  roofBase: number,
  lat: number,
  lng: number,
  bearing: number,
) {
  const { panels, capacity, cost } = layoutPanels(width, depth, s)
  const placed = panels.length
  const kw = (placed * s.watts) / 1000
  const climate = siteClimate(s, lat, lng)
  const { pitch, projection } = roofGeometry(depth, s)
  const block = obstruction(s)
  const groups = [1, -1]
    .map((face) => {
      const onFace = panels.filter((p) => p.face === face)
      const centers = block ? onFace.map(({ x, z, y }) => ({ x, z, y: y + roofBase })) : []
      return {
        face,
        centers,
        count: onFace.length,
        normalZ: face * sin(pitch),
        plane: 0,
        blocked: 0,
        kwh: 0,
      }
    })
    .filter((group) => group.count)
  const sky = (1 + projection) / 2
  let blockedKwh = 0
  const months = monthIds.map((_, i) => {
    const days = new Date(Date.UTC(2025, i + 1, 0)).getUTCDate()
    const date = '2025-' + String(i + 1).padStart(2, '0') + '-15'
    const { ghi, dhi } = climate?.months[i] ?? { ghi: s.sunHours, dhi: s.sunHours / 2 }
    for (const g of groups) g.plane = g.blocked = 0
    let horizontal = 0
    for (let hour = 5.5; hour < 20; hour++) {
      const sun = sunVector(lat, lng, date, hour, bearing)
      const { y, z } = sun
      if (y <= 0) continue
      horizontal += y
      for (const g of groups) {
        const beam = y * projection + z * g.normalZ
        if (beam <= 0) continue
        g.plane += beam
        if (block) g.blocked += beam * shaded(g.centers, sun, block)
      }
    }
    // Isotropic sky and 0.2 ground reflectance. Direct irradiance scaled to horizontal beam energy.
    const direct = (ghi - dhi) / horizontal
    const diffuse = dhi * sky + ghi * 0.2 * (1 - sky)
    return groups.reduce((month, g) => {
      const energy = ((g.count * s.watts) / 1000) * days * (1 - s.loss / 100) * (1 - s.shade / 100)
      blockedKwh += g.blocked * direct * energy
      const output = (direct * Math.max(0, g.plane - g.blocked) + diffuse) * energy
      g.kwh += output
      return month + output
    }, 0)
  })
  const kwh = months.reduce((sum, m) => sum + m, 0)
  const used = months.reduce((sum, m) => sum + Math.min((m * s.selfUse) / 100, s.usage), 0)
  const saved = used * s.buy
  const revenue = (kwh - used) * s.sell
  const net = saved + revenue - (placed ? s.maintenance : 0)
  return {
    panels,
    faces: groups.map(({ face, count, kwh }) => ({ face, count, kwh })),
    capacity,
    blockedKwh,
    kw,
    kwh,
    months,
    used,
    saved,
    revenue,
    cost,
    net,
    payback: net > 0 ? cost / net : null,
  }
}
