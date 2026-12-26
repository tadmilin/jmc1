import assert from 'node:assert/strict'
import {
  estimateSolar,
  initialSolar,
  layoutPanels,
  obstruction,
  roofGeometry,
  solarSchema,
  sunVector,
} from '../src/app/home-design/solar'

const lat = 13.75
const lng = 100.5
const noon = sunVector(lat, lng, '2026-12-21', 12.25, 180)
assert.ok(Math.abs(noon.altitude - 52.8) < 0.25 && Math.abs(noon.azimuth - 180) < 1)
assert.ok(noon.z > 0 && sunVector(lat, lng, '2024-06-21', 12, 180).z < 0)
assert.ok(sunVector(lat, lng, '2024-02-29', 0, 180).y < 0)
const morning = sunVector(lat, lng, '2024-02-29', 8, 180)
const east = sunVector(lat, lng, '2024-02-29', 8, 90)
assert.ok(morning.x > 0 && Math.abs(east.z - morning.x) < 1e-9)
assert.ok(Math.abs(Math.hypot(east.x, east.y, east.z) - 1) < 1e-9)

const s = solarSchema.parse(initialSolar)
assert.deepEqual(solarSchema.parse({ ...s, roofType: undefined, panelFace: undefined }), s)
assert.equal(solarSchema.safeParse({ ...s, count: -1 }).success, false)
assert.equal(layoutPanels(1, 1, s).capacity, 0)
assert.equal(layoutPanels(1.734, 2.878, { ...s, tilt: 0 }).capacity, 1)
for (const tilt of [0, 35])
  for (const landscape of [0, 1])
    for (const offset of [0, 100]) {
      const { capacity, panels } = layoutPanels(10, 8, {
        ...s,
        tilt,
        landscape,
        count: 100,
        offsetX: offset,
        offsetZ: offset,
      })
      assert.equal(panels.length, capacity)
      const projection = Math.cos((tilt * Math.PI) / 180)
      panels.forEach(({ x, z, w, d }, i) => {
        assert.ok(Math.abs(x) + w / 2 <= 5 - 0.29999)
        assert.ok(Math.abs(z) + (d / 2 + 0.29999) * projection <= 4)
        for (const p of panels.slice(0, i))
          assert.ok(Math.abs(x - p.x) >= w || Math.abs(z - p.z) >= d * projection)
      })
    }
const flat = {
  ...s,
  count: 4,
  tilt: 0,
  loss: 0,
  shade: 0,
  sunHours: 5,
  watts: 500,
  selfUse: 100,
  usage: 100,
  sell: 2,
}
const annual = estimateSolar(flat, 10, 8, 3, lat, lng, 180)
assert.equal(annual.kwh, 3650)
assert.equal(annual.used, 1200)
assert.equal(annual.revenue, 2450 * 2)
assert.equal(annual.net, 1200 * s.buy + annual.revenue - s.maintenance)
assert.equal(annual.payback, (4 * s.price + s.install) / annual.net)
assert.equal(estimateSolar(s, 1, 1, 3, lat, lng, 180).cost, 0)
assert.equal(estimateSolar({ ...s, shade: 100 }, 10, 8, 3, lat, lng, 180).payback, null)
assert.equal(estimateSolar(s, 10, 8, 3, lat, lng, 180).revenue, 0)
const climate = { lat, lng, months: Array(12).fill({ ghi: 4, dhi: 2 }) }
assert.equal(estimateSolar({ ...flat, climate }, 10, 8, 3, lat, lng, 180).kwh, 2920)
assert.equal(estimateSolar({ ...flat, climate }, 10, 8, 3, lat + 1, lng, 180).kwh, 3650)
assert.equal(obstruction(s), null)
const neighbor = { ...s.neighbor, enabled: true, h: 18 }
const shaded = estimateSolar({ ...flat, neighbor }, 10, 8, 3, lat, lng, 180)
assert.ok(shaded.blockedKwh > 0 && shaded.kwh >= annual.kwh / 2)
assert.ok(Math.abs(shaded.kwh + shaded.blockedKwh - annual.kwh) < 1e-8)
assert.equal(estimateSolar({ ...flat, neighbor }, 10, 8, 20, lat, lng, 180).blockedKwh, 0)
assert.equal(estimateSolar({ ...flat, neighbor }, 1, 1, 3, lat, lng, 180).blockedKwh, 0)
const deck = { ...flat, roofType: 'flat' as const, tilt: 25 }
assert.equal(estimateSolar(deck, 10, 8, 3, lat, lng, 180).kwh, annual.kwh)
assert.equal(layoutPanels(10, 8, deck).roofArea, 80)
const gable = { ...deck, roofType: 'gable' as const, count: 9 }
const roof = roofGeometry(8, gable)
assert.ok(Math.abs(roof.rise - 4 * Math.tan((25 * Math.PI) / 180)) < 1e-9)
const split = estimateSolar(gable, 10, 8, 3, lat, lng, 180)
assert.deepEqual(
  split.faces.map((f) => f.count),
  [5, 4],
)
assert.equal(split.cost, 9 * gable.price + gable.install)
assert.equal(estimateSolar({ ...gable, sunHours: 0 }, 10, 8, 3, lat, lng, 180).kwh, 0)
for (const offsetZ of [0, 100]) {
  const { panels, capacity } = layoutPanels(10, 8, { ...gable, count: 100, offsetZ })
  assert.equal(capacity, 2 * layoutPanels(10, 8, { ...gable, panelFace: 'front' }).capacity)
  for (const p of panels) {
    const clearance = (p.d / 2 + 0.29999) * roof.projection
    assert.ok(p.z * p.face >= clearance && Math.abs(p.z) + clearance <= 4)
    assert.equal(p.y, roof.height(p.z, 0.203))
  }
}
const front = estimateSolar({ ...gable, panelFace: 'front', count: 5 }, 10, 8, 3, lat, lng, 180)
const rear = estimateSolar({ ...gable, panelFace: 'back', count: 4 }, 10, 8, 3, lat, lng, 180)
assert.ok(front.kwh / 5 > rear.kwh / 4)
assert.ok(Math.abs(front.kwh + rear.kwh - split.kwh) < 1e-8)
const splitShadow = estimateSolar({ ...gable, neighbor }, 10, 8, 3, lat, lng, 180)
assert.ok(splitShadow.blockedKwh > 0)
assert.ok(Math.abs(splitShadow.kwh + splitShadow.blockedKwh - split.kwh) < 1e-8)
console.log(
  'Checked Thai sun angles, mono/gable/flat roofs, panel spacing, shadows, production and payback',
)
