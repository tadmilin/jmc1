import * as T from 'three'
import { opening, type Project, type Picked, type Room, type View } from './design'
import { layoutPanels, obstruction, roofGeometry } from './solar'

export function dispose(root: T.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.Mesh || obj instanceof T.Line) {
      obj.geometry.dispose()
      obj.material.map?.dispose()
      obj.material.dispose()
    }
  })
}

function finish(type: Room['finish'] | 'grass', width: number, depth: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')!
  let seed = 127
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grey = (v: number) => 'rgb(' + v + ',' + v + ',' + v + ')'
  ctx.fillStyle = grey(248)
  ctx.fillRect(0, 0, 512, 512)
  if (type === 'wood') {
    for (let y = 0; y < 512; y += 32) {
      for (let x = -(y % 96) * 2; x < 512; x += 256) {
        ctx.fillStyle = grey(227 + random() * 28)
        ctx.fillRect(x, y, 256, 32)
        for (let j = 0; j < 60; j++) {
          ctx.fillStyle = 'rgba(77,43,19,.045)'
          ctx.fillRect(x + random() * 156, y + random() * 31, random() * 100, random() + 0.15)
        }
        ctx.strokeStyle = '#6a483464'
        ctx.strokeRect(x, y, 256, 32)
      }
    }
  } else if (type === 'tile') {
    for (let i = 0; i < 512; i += 128) {
      ctx.strokeStyle = '#a7a3a0'
      ctx.lineWidth = 1.8
      ctx.strokeRect(0, i, 512, 128)
      ctx.strokeRect(i, 0, 128, 512)
    }
  }
  const grass = type === 'grass'
  const pixels = ctx.getImageData(0, 0, 512, 512)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = (random() - 0.5) * (grass ? 70 : type === 'stone' ? 42 : 12)
    for (let k = 0; k < 3; k++) pixels.data[i + k] = pixels.data[i + k]! + noise
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.repeat.set(width / 2.4, depth / 2.4)
  map.anisotropy = 4
  return map
}

export function house(
  p: Project,
  floor: number,
  view: View,
  selected: Picked | null,
  refresh: () => void,
  fullWalls: boolean,
) {
  const root = new T.Group()
  const { width: w, depth: d, height: h, trim, yard } = p
  const exterior = view === 'outside'
  const frame = view === 'frame'
  const cut = view === 'inside' && !fullWalls
  const instances: { matrix: T.Matrix4; color: string; pick?: Picked }[] = []
  let base = 0
  const temp = new T.Object3D()
  function box(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: string,
    pick?: Picked,
    rotation = 0,
    tilt = 0,
  ) {
    if (width <= 0 || height <= 0 || depth <= 0) return
    temp.position.set(x, base + y, z)
    temp.scale.set(width, height, depth)
    temp.rotation.set(tilt, rotation, 0)
    temp.updateMatrix()
    instances.push({ matrix: temp.matrix.clone(), color, pick })
  }
  function surface(
    x: number,
    z: number,
    width: number,
    depth: number,
    color: string,
    material: Room['finish'] | 'grass',
    i?: number,
  ) {
    const mat = new T.MeshStandardMaterial({
      color,
      map: finish(material, width, depth),
      roughness: 0.82,
    })
    const m = new T.Mesh(new T.PlaneGeometry(width, depth), mat)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, i === undefined ? -0.235 : base, z)
    m.receiveShadow = true
    if (i !== undefined) m.userData.pick = { kind: 'room', i }
    root.add(m)
  }
  function print(
    url: string | undefined,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    angle: number,
  ) {
    if (!url) return
    const tex = new T.TextureLoader().load(url, refresh)
    tex.colorSpace = T.SRGBColorSpace
    const m = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshStandardMaterial({ map: tex }),
    )
    m.rotation.y = angle
    m.position.set(x, y, z)
    m.receiveShadow = true
    root.add(m)
  }
  const plinth = '#d5d1c8'
  if (yard > 0) {
    surface(w / 2, d / 2, w + yard * 2, d + yard * 2, p.lawn, 'grass')
    box(w / 2, -0.37, d / 2, w + yard * 2, 0.26, d + yard * 2, '#c3c9b5')
    for (let j = 0; j < Math.floor(yard / 0.47); j++) {
      box(w * 0.3, -0.202, d + 0.26 + j * 0.47, Math.min(1.72, w * 0.52), 0.08, 0.4, '#efeadd')
    }
  }
  const block = obstruction(p.solar)
  if (block) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(block.w, block.h + 0.5, block.d),
      new T.MeshStandardMaterial({
        color: '#879eb3',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    )
    mesh.position.set(w / 2 + block.x, block.h / 2 - 0.25, d / 2 + block.z)
    mesh.castShadow = true
    mesh.add(
      new T.LineSegments(
        new T.EdgesGeometry(mesh.geometry),
        new T.LineBasicMaterial({ color: '#66788e' }),
      ),
    )
    root.add(mesh)
  }
  const storeys = exterior || frame ? p.levels : [p.levels[floor]!]
  storeys.forEach((level, li) => {
    base = li * h
    box(w / 2, -0.12, d / 2, w + 0.22, 0.22, d + 0.22, plinth)
    box(w / 2, -0.052, d / 2, w + 0.25, 0.048, d + 0.25, trim)
    if (!frame) {
      level.rooms.forEach((r, i) => {
        surface(
          ((r.x + r.x2) * w) / 2,
          ((r.z + r.z2) * d) / 2,
          (r.x2 - r.x) * w,
          (r.z2 - r.z) * d,
          r.color,
          r.finish,
          i,
        )
      })
    }
    const posts = new Set<string>()
    level.walls.forEach((wall, i) => {
      const { total, width, start, bottom, top, height } = opening(wall, p)
      if (total < 0.05) return
      const angle = -Math.atan2((wall.z2 - wall.z) * d, (wall.x2 - wall.x) * w)
      const x = wall.x * w,
        z = wall.z * d
      const t = wall.thick
      const id: Picked = { kind: 'wall', i }
      const active = selected?.kind === 'wall' && selected.i === i && !exterior
      const paint = wall.color
      const cap = cut
        ? Math.min(
            height,
            wall.z === 0 && wall.z2 === 0 ? 1.65 : wall.x === 1 && wall.x2 === 1 ? 0.93 : 0.52,
          )
        : height
      const px = (at: number, side: number) => x + Math.cos(angle) * at + Math.sin(angle) * side
      const pz = (at: number, side: number) => z - Math.sin(angle) * at + Math.cos(angle) * side
      function span(
        a: number,
        b: number,
        lo: number,
        hi: number,
        thickness: number,
        color: string,
        side = 0,
      ) {
        const mid = (a + b) / 2
        box(
          px(mid, side),
          (lo + hi) / 2,
          pz(mid, side),
          b - a,
          hi - lo,
          thickness,
          color,
          id,
          angle,
        )
      }
      if (frame) {
        for (let k = 0; k <= Math.ceil(total / 4); k++) {
          const at = (k * total) / Math.ceil(total / 4)
          const key = px(at, 0).toFixed(2) + ',' + pz(at, 0).toFixed(2)
          if (posts.has(key)) continue
          posts.add(key)
          span(at - 0.12, at + 0.12, 0, h - 0.2, 0.24, '#d3cfc3')
        }
        span(-0.13, total + 0.13, h - 0.23, h, 0.26, '#b5bec4')
        return
      }
      const end = start + width
      function solid(a: number, b: number) {
        if (b - a < 0.001) return
        span(a, b, 0, cap, t, paint)
        span(a, b, 0, 0.079, t + 0.024, trim)
        if (cut || active) span(a, b, cap, cap + 0.025, t + 0.016, active ? '#2a54df' : '#817767')
        if (!cut) span(a, b, cap - 0.047, cap, t + 0.018, '#efe9df')
      }
      if (width < 0.1) solid(-0.025, total + 0.025)
      else {
        solid(-0.025, start)
        solid(end, total + 0.025)
        if (bottom) {
          span(start, end, 0, Math.min(cap, bottom), t, paint)
          span(start, end, 0, 0.079, t + 0.024, trim)
          if (cap > bottom)
            span(start - 0.045, end + 0.045, bottom - 0.032, bottom, t + 0.099, '#dfcdb7')
        }
        if (cap > top) span(start, end, top, cap, t, paint)
        const frameTop = Math.min(cap, top)
        if (frameTop > bottom) {
          span(start, start + 0.055, bottom, frameTop, t + 0.03, trim)
          span(end - 0.055, end, bottom, frameTop, t + 0.03, trim)
          if (top <= cap) span(start, end, top - 0.065, top, t + 0.03, trim)
          if (wall.opening !== 'door') {
            if (!cut && top + 0.13 < height) {
              span(start - 0.076, end + 0.076, top, top + 0.045, t + 0.07, trim)
              for (const edge of [start, end])
                span(edge - 0.026, edge + 0.026, bottom, top, t + 0.048, trim)
            }
            span(start, end, bottom, bottom + 0.045, t + 0.046, trim)
            const panes = Math.ceil(width / 1.05)
            for (let j = 1; j < panes; j++) {
              const at = start + (j * width) / panes
              span(at - 0.021, at + 0.021, bottom, frameTop, 0.074, trim)
            }
            const glass = new T.Mesh(
              new T.BoxGeometry(width, frameTop - bottom, 0.018),
              new T.MeshStandardMaterial({
                color: '#80bdd1',
                transparent: true,
                opacity: 0.27,
                roughness: 0.12,
                depthWrite: false,
              }),
            )
            glass.position.set(
              px(start + width / 2, 0),
              base + (bottom + frameTop) / 2,
              pz(start + width / 2, 0),
            )
            glass.rotation.y = angle
            glass.userData.pick = id
            root.add(glass)
          } else if (!cut && width > 0.19) {
            span(start + 0.06, end - 0.06, 0, top - 0.07, 0.044, trim)
            for (let j = 1; j < 7; j++)
              span(
                start + 0.075,
                end - 0.075,
                (j * top) / 7,
                (j * top) / 7 + 0.009,
                0.048,
                '#3c302b',
              )
            span(end - 0.205, end - 0.125, top * 0.4, top * 0.48, 0.055, '#32291e')
            span(
              Math.max(start + 0.06, end - 0.31),
              end - 0.12,
              top * 0.45,
              top * 0.465,
              0.14,
              '#dac48f',
            )
          }
        } else if (bottom) span(start, end, cap, cap + 0.025, t + 0.03, trim)
      }
      if (
        !cut &&
        total > 1.6 &&
        wall.opening === 'glass' &&
        wall.z === 1 &&
        wall.z2 === 1 &&
        !p.photos.front
      ) {
        const stop = Math.min(total - 0.05, end + 0.86)
        for (let at = end + 0.065; at < stop; at += 0.087) {
          span(at, at + 0.042, 0.075, cap - 0.05, 0.065, trim, t / 2 + 0.029)
        }
      }
    })
    if (view === 'walk') {
      box(w / 2, h + 0.05, d / 2, w + 0.15, 0.11, d + 0.15, '#fbf8ef')
      for (const room of level.rooms) {
        const rw = (room.x2 - room.x) * w,
          rd = (room.z2 - room.z) * d
        if (rw < 1.5 || rd < 1.5) continue
        for (const x of [0.22, 0.78])
          for (const z of [0.22, 0.78]) {
            box(room.x * w + x * rw, h - 0.018, room.z * d + z * rd, 0.15, 0.026, 0.15, '#857d73')
            box(room.x * w + x * rw, h - 0.033, room.z * d + z * rd, 0.115, 0.012, 0.115, '#fff9df')
          }
      }
      print(p.photos.interior, w / 2, h / 2, 0.26, w, h, 0)
    }
  })
  if (exterior) {
    base = storeys.length * h
    const { pitch, rise, run, gable, projection, height: roofY } = roofGeometry(d, p.solar)
    box(w / 2, 0.09, d / 2, w + 0.16, 0.2, d + 0.15, trim)
    if (rise > 0.001) {
      const shape = new T.Shape()
      shape.moveTo(0, 0)
      shape.lineTo(d, 0)
      shape.lineTo(run, rise)
      shape.closePath()
      const wedge = new T.Mesh(
        new T.ExtrudeGeometry(shape, { depth: w + 0.12, bevelEnabled: false }),
        new T.MeshStandardMaterial({ color: p.levels.at(-1)!.walls[0]?.color || '#eee6d7' }),
      )
      wedge.position.set(-0.06, base + 0.18, d)
      wedge.rotation.y = Math.PI / 2
      wedge.castShadow = wedge.receiveShadow = true
      root.add(wedge)
    }
    const roofPart = (
      x: number,
      z: number,
      offset: number,
      width: number,
      height: number,
      depth: number,
      color: string,
    ) => {
      box(
        w / 2 + x,
        roofY(z, offset),
        d / 2 + z,
        width,
        height,
        depth,
        color,
        undefined,
        0,
        gable && z < 0 ? -pitch : pitch,
      )
    }
    const span = run + (gable ? 0.38 : 0.76)
    for (const z of gable ? [-span / 2, span / 2] : [0]) {
      roofPart(0, z, 0, w + 0.85, 0.16, span / projection, p.roof)
      if (p.solar.roofType !== 'flat') {
        for (let x = -w / 2 - 0.29; x < w / 2 + 0.34; x += 0.34)
          roofPart(x, z, 0.093, 0.027, 0.032, (span - 0.01) / projection, p.roof)
      }
      for (const side of [-1, 1]) {
        roofPart(side * (w / 2 + 0.44), z, -0.025, 0.056, 0.23, span / projection, trim)
      }
    }
    if (gable) box(w / 2, roofY(0) + 0.09, d / 2, w + 0.95, 0.13, 0.24, p.roof)
    for (const panel of layoutPanels(w, d, p.solar).panels) {
      const { x, z, w: pw, d: pd } = panel
      roofPart(x, z, 0.165, pw, 0.065, pd, '#bac4cd')
      roofPart(x, z, 0.203, pw - 0.048, 0.015, pd - 0.048, '#183253')
      for (let i = 1; i < Math.round(pw / 0.18); i++)
        roofPart(
          x - pw / 2 + (i * pw) / Math.round(pw / 0.18),
          z,
          0.213,
          0.008,
          0.006,
          pd - 0.05,
          '#7187a0',
        )
      for (let i = 1; i < Math.round(pd / 0.18); i++)
        roofPart(
          x,
          z + (-pd / 2 + (i * pd) / Math.round(pd / 0.18)) * projection,
          0.214,
          pw - 0.05,
          0.005,
          0.009,
          '#7187a0',
        )
    }
    const tall = base
    print(p.photos.front, w / 2, tall / 2, d + 0.27, w, tall, 0)
    print(p.photos.back, w / 2, tall / 2, -0.27, w, tall, Math.PI)
    print(p.photos.left, -0.27, tall / 2, d / 2, d, tall, -Math.PI / 2)
    print(p.photos.right, w + 0.27, tall / 2, d / 2, d, tall, Math.PI / 2)
  }
  const batch = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.74 }),
    instances.length,
  )
  const color = new T.Color()
  instances.forEach(({ matrix, color: tint }, i) => {
    batch.setMatrixAt(i, matrix)
    batch.setColorAt(i, color.set(tint))
  })
  batch.castShadow = batch.receiveShadow = true
  batch.userData.picks = instances.map((b) => b.pick)
  root.add(batch)
  return root
}
