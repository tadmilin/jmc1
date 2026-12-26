import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { furniture, makeFurniture } from './furniture'
import { clamp, round, type Item, type Picked, type Project, type View, type Point } from './design'
import { dispose, house } from './house'
import { roofGeometry, sunVector } from './solar'

export function makeViewport(
  canvas: HTMLCanvasElement,
  north: HTMLElement,
  select: (p: Picked) => void,
  move: (i: number, pt: Point) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.025, 600)
  const controls = new OrbitControls(camera, canvas)
  const sun = new T.DirectionalLight('#fff3d9', 2.1)
  const sky = new T.HemisphereLight('#f7fbff', '#eddaca', 1.75)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(window.innerWidth < 650 ? 1024 : 2048)
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 2.4
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const ground = new T.Mesh(new T.PlaneGeometry(360, 360), new T.ShadowMaterial({ opacity: 0.15 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.51
  ground.receiveShadow = true
  const highlight = new T.Box3Helper(new T.Box3(), 0x2a54df)
  highlight.visible = false
  // Soft contact darkening under furniture, independent of the moving sun.
  const contact = document.createElement('canvas')
  contact.width = contact.height = 128
  const ctx = contact.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#26180eb0')
  gradient.addColorStop(0.55, '#26180e63')
  gradient.addColorStop(1, '#26180e00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(contact),
      transparent: true,
      depthWrite: false,
    }),
    200,
  )
  shade.frustumCulled = false
  shade.raycast = () => {}
  scene.add(sun, sun.target, sky, ground, highlight, shade)
  let p: Project,
    view: View,
    floor = 0,
    fullWalls = false,
    root: T.Group | undefined,
    selected: Picked | null = null
  let items = new Map<string, T.Object3D>()
  let raf = 0,
    stopped = false
  function render() {
    const b = (p.bearing * Math.PI) / 180
    const n = new T.Vector3(Math.sin(b), 0, Math.cos(b)).applyAxisAngle(
      new T.Vector3(0, 1, 0),
      -controls.getAzimuthalAngle(),
    )
    north.style.transform = 'rotate(' + Math.atan2(n.x, -n.z) + 'rad)'
    renderer.render(scene, camera)
  }
  function request() {
    if (!raf && !stopped)
      raf = requestAnimationFrame(() => {
        raf = 0
        if (p) render()
      })
  }
  function refresh() {
    renderer.shadowMap.needsUpdate = true
    request()
  }
  controls.addEventListener('change', request)
  function fit() {
    const walk = view === 'walk'
    const room =
      p.levels[floor]!.rooms[selected?.kind === 'room' ? selected.i : 0] ??
      p.levels[floor]!.rooms[0]!
    controls.enablePan = !walk
    controls.enableZoom = !walk
    controls.rotateSpeed = walk ? -0.48 : 0.74
    controls.minDistance = walk ? 0.015 : 0.45
    controls.maxDistance = walk ? 0.015 : 300
    controls.minPolarAngle = walk ? 0.35 : 0.025
    controls.maxPolarAngle = walk ? Math.PI - 0.25 : Math.PI * 0.499
    camera.fov = walk ? 73 : 34
    if (walk) {
      const x = ((room.x + room.x2) * p.width) / 2
      const z = (room.z * 0.11 + room.z2 * 0.89) * p.depth
      controls.target.set(x, 1.56, z)
      camera.position.set(x, 1.563, z + 0.015)
    } else {
      const tall =
        view === 'inside'
          ? 1
          : p.height * p.levels.length +
            (view === 'outside' ? roofGeometry(p.depth, p.solar).rise : 0)
      const w = p.width + p.yard * 1.74
      const d = p.depth + p.yard * 1.74
      const extent = Math.max(
        (w * 0.9 + d * 0.43) / camera.aspect,
        (d * 0.9 + w * 0.43) * 0.74 + tall * 0.8,
      )
      const distance =
        (extent / (2 * Math.tan((camera.fov * Math.PI) / 360))) * (view === 'inside' ? 1.29 : 1.15)
      controls.target.set(p.width / 2, Math.max(0, (tall - 1) * 0.47), p.depth / 2)
      camera.position
        .copy(controls.target)
        .addScaledVector(
          new T.Vector3(0.47, view === 'inside' ? 1.19 : 0.78, 1).normalize(),
          distance,
        )
      camera.far = Math.max(600, distance * 2)
      controls.maxDistance = Math.max(300, distance * 1.75)
    }
    camera.updateProjectionMatrix()
    controls.update()
    request()
  }
  function size() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65, Math.sqrt(2400000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (p) fit()
  }
  const observer = new ResizeObserver(size)
  observer.observe(canvas)
  size()
  function mark() {
    highlight.visible = false
    if (!selected || view !== 'inside') return
    const { kind, i } = selected
    if (kind === 'item') {
      const obj = items.get(floor + '-' + i)
      if (obj) {
        highlight.box.setFromObject(obj).expandByScalar(0.035)
        highlight.visible = true
      }
    }
    if (kind === 'room') {
      const room = p.levels[floor]?.rooms[i]
      if (room) {
        highlight.box.min.set(room.x * p.width + 0.025, 0.065, room.z * p.depth + 0.025)
        highlight.box.max.set(room.x2 * p.width - 0.025, 0.075, room.z2 * p.depth - 0.025)
        highlight.visible = true
      }
    }
  }
  function place(obj: T.Object3D, item: Item, level: number) {
    const meta = furniture[item.kind]
    obj.rotation.y = (-item.rotation * Math.PI) / 180
    obj.scale.set(item.w / meta.w, item.h / meta.h, item.d / meta.d)
    const outside = item.x < 0 || item.z < 0 || item.x > p.width || item.z > p.depth
    obj.position.set(
      item.x,
      level * p.height + (outside && level === 0 ? -0.23 : item.kind === 'rug' ? 0.003 : 0.021),
      item.z,
    )
  }
  function furnish() {
    const next = new Map<string, T.Object3D>()
    if (view !== 'frame')
      p.levels.forEach((level, index) => {
        if (index !== floor && view !== 'outside') return
        level.items.forEach((item, i) => {
          const key = index + '-' + i
          const old = items.get(key)
          const id = item.kind + item.color
          let mesh: T.Object3D
          if (old && old.userData.id === id) {
            mesh = old
            items.delete(key)
          } else {
            mesh = makeFurniture(item.kind, item.color)
            mesh.userData = { id, pick: { kind: 'item', i } }
            scene.add(mesh)
          }
          place(mesh, item, view === 'outside' ? index : 0)
          next.set(key, mesh)
        })
      })
    for (const old of items.values()) {
      scene.remove(old)
      dispose(old)
    }
    items = next
    shade.count = 0
    if (view === 'inside' || view === 'walk') {
      const footprint = new T.Object3D()
      p.levels[floor]!.items.forEach((item, i) => {
        if (item.kind === 'rug') return
        const mesh = items.get(floor + '-' + i)!
        footprint.position.copy(mesh.position)
        footprint.position.y += 0.001
        footprint.rotation.copy(mesh.rotation)
        const scale = item.kind === 'tree' ? 0.34 : 1.54
        footprint.scale.set(item.w * scale, 1, item.d * scale)
        footprint.updateMatrix()
        shade.setMatrixAt(shade.count++, footprint.matrix)
      })
    }
    shade.instanceMatrix.needsUpdate = true
  }
  function update(next: Project, f: number, v: View, sel: Picked | null, full: boolean) {
    const enter =
      v === 'walk' && sel?.kind === 'room' && (selected?.kind !== 'room' || selected.i !== sel.i)
    const changed =
      view !== v ||
      floor !== f ||
      !p ||
      p.width !== next.width ||
      p.depth !== next.depth ||
      p.levels.length !== next.levels.length
    const itemsChanged =
      changed ||
      p.height !== next.height ||
      next.levels.some((level, i) => level.items !== p.levels[i]?.items)
    const redraw =
      changed ||
      fullWalls !== full ||
      !p ||
      next.levels.some(
        (level, i) => level.rooms !== p.levels[i]?.rooms || level.walls !== p.levels[i]?.walls,
      ) ||
      p.height !== next.height ||
      p.photos !== next.photos ||
      p.trim !== next.trim ||
      p.roof !== next.roof ||
      p.yard !== next.yard ||
      p.lawn !== next.lawn ||
      p.solar.neighbor !== next.solar.neighbor ||
      (v === 'outside' &&
        (p.solar.roofType !== next.solar.roofType ||
          p.solar.panelFace !== next.solar.panelFace ||
          p.solar.tilt !== next.solar.tilt ||
          p.solar.count !== next.solar.count ||
          p.solar.landscape !== next.solar.landscape ||
          p.solar.offsetX !== next.solar.offsetX ||
          p.solar.offsetZ !== next.solar.offsetZ)) ||
      (sel?.kind === 'wall' ? sel.i : -1) !== (selected?.kind === 'wall' ? selected.i : -1)
    p = next
    floor = f
    view = v
    selected = sel
    fullWalls = full
    if (redraw) {
      if (root) {
        scene.remove(root)
        dispose(root)
      }
      root = house(p, floor, view, sel, refresh, full)
      scene.add(root)
      refresh()
    }
    if (itemsChanged) {
      furnish()
      refresh()
    }
    mark()
    if (changed || enter) fit()
    request()
  }
  function light(date: string, hour: number) {
    const dir = sunVector(p.lat, p.lng, date, hour, p.bearing)
    const radius =
      Math.hypot(p.width + 2 * p.yard, p.depth + 2 * p.yard, p.height * p.levels.length) * 0.59 + 3
    sun.target.position.set(
      p.width / 2,
      view === 'outside' ? p.height * p.levels.length * 0.5 : 0,
      p.depth / 2,
    )
    const block = p.solar.neighbor
    const distance = block.enabled
      ? Math.max(radius * 2, Math.hypot(block.x, block.z, block.h) + Math.max(block.w, block.d))
      : radius * 2
    sun.position.set(dir.x, dir.y, dir.z).multiplyScalar(distance).add(sun.target.position)
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.1,
      far: distance + radius * 2,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.visible = dir.y > 0
    sun.intensity = dir.y > 0 ? 2.45 * Math.min(1, dir.y * 4) : 0
    sun.color.set('#ffb971').lerp(new T.Color('#fff7e6'), clamp(dir.y * 2, 0, 1))
    sky.intensity = 0.22 + clamp((dir.y + 0.11) * 4, 0, 1) * (view === 'walk' ? 2.02 : 1.67)
    refresh()
  }
  const ray = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const pointer = new T.Vector2()
  function aim(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    ray.setFromCamera(pointer, camera)
  }
  let start:
    | { x: number; y: number; id: number; pick?: Picked; drag?: T.Object3D; delta?: T.Vector3 }
    | undefined
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || view === 'outside' || view === 'frame') return
    aim(e)
    const hit = ray
      .intersectObjects(scene.children)
      .find((v) => v.object.userData.pick || v.object.userData.picks?.[v.instanceId!])
    const pick = hit?.object.userData.pick ?? hit?.object.userData.picks?.[hit.instanceId!]
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, pick }
    if (
      pick?.kind === 'item' &&
      view === 'inside' &&
      selected?.kind === 'item' &&
      selected.i === pick.i
    ) {
      const drag = items.get(floor + '-' + pick.i)
      const pt = ray.ray.intersectPlane(plane, new T.Vector3())
      if (drag && pt) {
        shade.visible = false
        controls.enabled = false
        canvas.setPointerCapture(e.pointerId)
        start.drag = drag
        start.delta = drag.position.clone().sub(pt)
      }
    }
  }
  function moving(e: PointerEvent) {
    if (!start?.drag || start.id !== e.pointerId) return
    aim(e)
    const pt = ray.ray.intersectPlane(plane, new T.Vector3())?.add(start.delta!)
    if (!pt) return
    const y = p.yard
    start.drag.position.x = round(clamp(pt.x, -y, p.width + y))
    start.drag.position.z = round(clamp(pt.z, -y, p.depth + y))
    mark()
    refresh()
  }
  function up(e: PointerEvent) {
    if (!start || start.id !== e.pointerId) return
    const { x, y, pick, drag } = start
    start = undefined
    controls.enabled = true
    shade.visible = true
    if (e.type === 'pointercancel') {
      if (drag) {
        furnish()
        mark()
        refresh()
      }
      return
    }
    if (!pick) return
    if (Math.hypot(e.clientX - x, e.clientY - y) < 5) {
      if (drag) {
        furnish()
        mark()
        refresh()
      }
      select(pick)
    } else if (drag) move(pick.i, { x: drag.position.x, z: drag.position.z })
  }
  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', moving)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  function step(forward: number, right: number) {
    if (view !== 'walk') return
    const dir = camera.getWorldDirection(new T.Vector3())
    dir.y = 0
    dir.normalize()
    const pos = controls.target
    const x = clamp(pos.x + forward * dir.x - right * dir.z, 0.28, p.width - 0.28)
    const z = clamp(pos.z + forward * dir.z + right * dir.x, 0.28, p.depth - 0.28)
    camera.position.x += x - pos.x
    camera.position.z += z - pos.z
    pos.set(x, pos.y, z)
    controls.update()
    request()
  }
  return {
    update,
    light,
    fit,
    step,
    zoom: (factor: number) => {
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target)
      controls.update()
      request()
    },
    capture: () => {
      const showHighlight = highlight.visible
      highlight.visible = false
      scene.background = new T.Color('#edf2f7')
      try {
        render()
        return canvas.toDataURL('image/png')
      } finally {
        scene.background = null
        highlight.visible = showHighlight
        request()
      }
    },
    destroy: () => {
      stopped = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', down, true)
      canvas.removeEventListener('pointermove', moving)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      dispose(scene)
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
