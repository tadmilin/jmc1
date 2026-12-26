import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ImagePlus, ScanLine, Box, Trash2, RotateCw } from 'lucide-react'
import {
  blank,
  makeWall,
  projectSchema,
  resizeProject,
  type PhotoSlot,
  type Project,
  type View,
  type Wall,
} from './design'
import { newWalls } from './planImport'

const PhotoDepth = lazy(() => import('./PhotoDepth'))
const slots = {
  plan: 'แปลนจากด้านบน',
  interior: 'ผนังภายในด้านหลัง',
  front: 'หน้าบ้าน',
  left: 'ด้านซ้าย',
  back: 'หลังบ้าน',
  right: 'ด้านขวา',
}
const mode = (slot: PhotoSlot) =>
  slot === 'plan' ? 'plan' : slot === 'interior' ? 'walk' : 'outside'
async function readPhoto(file: File) {
  if (
    file.size > 16 * 1024 * 1024 ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  )
    throw Error()
  const bitmap = await createImageBitmap(file)
  try {
    const size = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bitmap.width * size))
    c.height = Math.max(1, Math.round(bitmap.height * size))
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(bitmap, 0, 0, c.width, c.height)
    const url = c.toDataURL('image/jpeg', 0.85)
    if (url.length > 2500000) throw Error()
    return url
  } finally {
    bitmap.close()
  }
}

// shortcut: Long dark horizontal/vertical strokes only, trace diagonals or photographic plans by hand.
export function detectLines(data: Uint8ClampedArray, size: number) {
  const result: Wall[] = []
  for (const vertical of [false, true]) {
    const rows: { lo: number; hi: number; start: number; end: number }[] = []
    for (let row = 0; row < size; row++) {
      let start = -1
      for (let k = 0; k <= size; k++) {
        const offset = (vertical ? k * size + row : row * size + k) * 4
        const dark = k < size && data[offset]! + data[offset + 1]! + data[offset + 2]! < 330
        if (dark && start < 0) start = k
        if (dark || start < 0) continue
        if (k - start >= size * 0.13) {
          const last = rows.find(
            (r) =>
              row - r.hi <= 2 &&
              Math.min(k, r.end) - Math.max(start, r.start) >=
                0.7 * Math.max(k - start, r.end - r.start),
          )
          if (last) last.hi = row
          else rows.push({ lo: row, hi: row, start, end: k })
        }
        start = -1
      }
    }
    for (const r of rows) {
      const pos = (r.lo + r.hi + 1) / 2 / size
      if (pos < 0.025 || pos > 0.975 || r.hi - r.lo > size * 0.055) continue
      const a = r.start / size,
        b = r.end / size
      result.push(vertical ? makeWall(pos, a, pos, b) : makeWall(a, pos, b, pos))
    }
  }
  return result.slice(0, 60)
}
type Props = {
  project: Project
  change: (patch: Partial<Project>) => void
  view: (v: View) => void
  trace: () => void
  floor: number
  resetSelection: () => void
  standalone: boolean
  opacity: number
  setOpacity: (n: number) => void
}

const edges = { left: 'ซ้าย', right: 'ขวา', top: 'บน', bottom: 'ล่าง' }
const full = { left: 0, right: 0, top: 0, bottom: 0 }

function FloorPlan({
  project,
  floor,
  change,
  resetSelection,
  view,
  trace,
  opacity,
  setOpacity,
}: Props) {
  const url = project.photos.plan!
  const preview = useRef<HTMLCanvasElement>(null)
  const [rotation, turn] = useState(0)
  const [crop, setCrop] = useState(full)
  const [width, setWidth] = useState(String(project.width))
  const [depth, setDepth] = useState(String(project.depth))
  const [action, setAction] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [lines, setLines] = useState<Wall[] | null>(null)
  const x = 100 - crop.left - crop.right
  const y = 100 - crop.top - crop.bottom
  const level = project.levels[floor]!
  const w = Number(width),
    d = Number(depth)
  const valid =
    projectSchema.shape.width.safeParse(w).success && projectSchema.shape.depth.safeParse(d).success
  const target = action === 'blank' ? blank() : level
  const walls = lines && valid ? newWalls(lines, target.walls, w, d) : []
  const overflow = walls.length + target.walls.length > 150

  useEffect(() => {
    setWidth(String(project.width))
    setDepth(String(project.depth))
    setAction('')
    turn(0)
    setCrop(full)
    setLines(null)
  }, [url, project.width, project.depth])

  useEffect(() => {
    const image = new Image()
    let active = true
    setReady(false)
    setError('')
    image.src = url
    image
      .decode()
      .then(() => {
        if (!active) return
        const c = preview.current!
        c.width = rotation % 2 ? image.height : image.width
        c.height = rotation % 2 ? image.width : image.height
        const ctx = c.getContext('2d')!
        ctx.translate(c.width / 2, c.height / 2)
        ctx.rotate((rotation * Math.PI) / 2)
        ctx.drawImage(image, -image.width / 2, -image.height / 2)
        setReady(true)
      })
      .catch(() => {
        if (active) setError('อ่านภาพไม่ได้ ลองเลือกรูปใหม่')
      })
    return () => {
      active = false
    }
  }, [url, rotation])

  function cropped(scan: boolean) {
    const src = preview.current!
    const c = document.createElement('canvas')
    const cw = Math.max(1, Math.round((src.width * x) / 100))
    const ch = Math.max(1, Math.round((src.height * y) / 100))
    c.width = scan ? 384 : cw
    c.height = scan ? 384 : ch
    const ctx = c.getContext('2d')!
    ctx.drawImage(
      src,
      Math.round((src.width * crop.left) / 100),
      Math.round((src.height * crop.top) / 100),
      cw,
      ch,
      0,
      0,
      c.width,
      c.height,
    )
    return c
  }
  function scan() {
    try {
      const ctx = cropped(true).getContext('2d')!
      setLines(detectLines(ctx.getImageData(0, 0, 384, 384).data, 384))
      setError('')
    } catch {
      setError('อ่านเส้นไม่ได้ ลองลากแนวผนังเอง')
    }
  }
  function apply(kind: 'trace' | 'auto') {
    if (!ready || !action || !valid || (kind === 'auto' && (!walls.length || overflow))) return
    if (
      action === 'blank' &&
      !window.confirm(
        'แทนห้อง ผนัง และของทั้งหมดของชั้น ' +
          (floor + 1) +
          ' ด้วยชั้นเปล่าและแปลนนี้? คุณยังย้อนกลับได้',
      )
    )
      return
    const plan =
      rotation || x !== 100 || y !== 100 ? cropped(false).toDataURL('image/jpeg', 0.9) : url
    if (!projectSchema.shape.photos.shape.plan.safeParse(plan).success) {
      setError('บันทึกภาพไม่ได้ ลองใช้รูปที่เล็กลง')
      return
    }
    const resized = resizeProject(project, w, d)
    const current = action === 'blank' ? target : resized.levels[floor]!
    if (kind === 'auto') current.walls = [...current.walls, ...walls]
    resized.levels[floor] = current
    change({ ...resized, photos: { ...project.photos, plan } })
    resetSelection()
    if (kind === 'auto') {
      setAction('append')
      view('inside')
    } else trace()
  }

  return (
    <>
      <h3>ปรับกรอบแปลน · ชั้น {floor + 1}</h3>
      <p>ให้หน้าบ้านอยู่ด้านล่าง แล้วตัดขอบจนกรอบสีฟ้าพอดีกับผนังรอบบ้าน</p>
      <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg">
        <canvas
          ref={preview}
          className="block max-h-[42dvh] max-w-full"
          aria-label="ตัวอย่างกรอบแปลน"
        />
        <svg
          className="absolute ring-2 ring-inset ring-sky-500"
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          style={{
            left: crop.left + '%',
            top: crop.top + '%',
            width: x + '%',
            height: y + '%',
            boxShadow: '0 0 0 999px #0f19388c',
          }}
          aria-label="แนวผนังที่จะเพิ่ม"
        >
          {walls.map((line, i) => (
            <line
              key={i}
              x1={line.x}
              y1={line.z}
              x2={line.x2}
              y2={line.z2}
              stroke="#ff6824"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
      <div className="hd-row">
        <button
          className="hd-secondary"
          onClick={() => {
            turn((rotation + 1) % 4)
            setLines(null)
            setCrop(full)
          }}
        >
          <RotateCw size={16} /> หมุน 90°
        </button>
        <button
          className="hd-secondary"
          onClick={() => {
            setCrop(full)
            setLines(null)
          }}
        >
          คืนกรอบเต็ม
        </button>
        {(Object.keys(edges) as (keyof typeof edges)[]).map((edge) => (
          <label className="hd-field" key={edge}>
            {edges[edge]} · {crop[edge]}%
            <input
              type="range"
              min={0}
              max={crop[edge] + (edge === 'left' || edge === 'right' ? x : y) - 10}
              step={0.5}
              value={crop[edge]}
              onChange={(e) => {
                setCrop({ ...crop, [edge]: e.target.valueAsNumber })
                setLines(null)
              }}
            />
          </label>
        ))}
      </div>
      <h3>ระยะจริงของกรอบ</h3>
      <div className="hd-row">
        <label className="hd-field">
          กว้าง (ม.)
          <input
            type="number"
            step=".01"
            min={2}
            max={50}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
          />
        </label>
        <label className="hd-field">
          ลึก (ม.)
          <input
            type="number"
            step=".01"
            min={2}
            max={50}
            value={depth}
            onChange={(e) => setDepth(e.target.value)}
          />
        </label>
      </div>
      <p className="hd-note">
        {valid
          ? 'พื้นที่ ' + (w * d).toFixed(2) + ' ตร.ม. · กรอบและขนาดใช้ร่วมกันทุกชั้น'
          : 'กรอกระยะ 2–50 เมตรทั้งสองด้าน'}
      </p>
      <label className="hd-field">
        ความชัดของแปลน
        <input
          type="range"
          min="0"
          max="1"
          step=".05"
          value={opacity}
          onChange={(e) => setOpacity(e.target.valueAsNumber)}
        />
      </label>
      <label className="hd-field">
        ชั้นนี้มี {level.walls.length} ผนัง · {level.items.length} ชิ้น
        <select value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">เลือกวิธีใช้แปลน</option>
          <option value="blank">เริ่มชั้นเปล่า ล้างห้องและของเดิม</option>
          <option value="append">เพิ่มในชั้นเดิม เก็บห้องและของไว้</option>
        </select>
      </label>
      <p>ใช้แปลนเส้นดำบนพื้นขาว ระบบอ่านแนวนอนและแนวตั้ง ตรวจเส้นสีส้มก่อนเพิ่มจริง</p>
      <button className="hd-secondary" disabled={!ready || !valid || !action} onClick={scan}>
        <ScanLine size={16} /> ตรวจแนวผนัง
      </button>
      {lines && valid && action && (
        <p role="status">
          {overflow
            ? 'เกิน 150 ผนังต่อชั้น กรุณาลากเอง'
            : !lines.length
              ? 'ไม่พบเส้นชัดเจน ลองลากเอง'
              : !walls.length
                ? 'ไม่มีแนวใหม่ เส้นที่ตรวจพบซ้ำกับผนังเดิม'
                : 'เพิ่มได้ ' + walls.length + ' แนว หลังตัดส่วนซ้ำ'}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {walls.length > 0 && !overflow && action && (
        <button className="hd-action" disabled={!ready} onClick={() => apply('auto')}>
          ใช้กรอบและสร้างผนัง 3D
        </button>
      )}
      <button
        className="hd-secondary"
        disabled={!ready || !valid || !action}
        onClick={() => apply('trace')}
      >
        ใช้กรอบและลากแนวผนังเอง
      </button>
    </>
  )
}

export default function Photos(props: Props) {
  const { project, change, view, standalone } = props
  const [slot, setSlot] = useState<PhotoSlot>('front')
  const [depth, setDepth] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const url = project.photos[slot]
  async function upload(file: File) {
    setMessage('')
    setBusy(true)
    try {
      const image = await readPhoto(file)
      change({ photos: { ...project.photos, [slot]: image } })
      view(mode(slot))
    } catch {
      setMessage('เปิดรูปไม่ได้ กรุณาใช้ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 16 MB')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <h2>ออกแบบจากรูป</h2>
      <p>เลือกด้านที่ถ่าย แล้วใส่รูปให้ตรงกับด้านนั้น รูปอยู่บนเครื่องคุณและจะรวมอยู่ในไฟล์แบบ</p>
      <label className="hd-field">
        ตำแหน่งรูป
        <select
          disabled={busy}
          value={slot}
          onChange={(e) => {
            const s = e.target.value as PhotoSlot
            setSlot(s)
            setMessage('')
            view(mode(s))
          }}
        >
          {Object.entries(slots).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
              {project.photos[k as PhotoSlot] ? ' ✓' : ''}
            </option>
          ))}
        </select>
      </label>
      {url && slot !== 'plan' && (
        <div
          className="hd-preview"
          style={{ backgroundImage: 'url(' + url + ')' }}
          role="img"
          aria-label={slots[slot]}
        ></div>
      )}
      <div className="flex gap-2">
        <label className="hd-secondary relative flex-1 overflow-hidden focus-within:ring-2">
          <ImagePlus size={18} />
          {busy ? 'กำลังอ่านรูป' : url ? 'เปลี่ยนรูป' : 'เลือกรูปจากเครื่อง'}
          <input
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label="เลือกรูปจากเครื่อง"
            disabled={busy}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void upload(f)
              e.target.value = ''
            }}
          />
        </label>
        {url && (
          <button
            className="hd-secondary"
            disabled={busy}
            aria-label="ลบรูปด้านนี้"
            onClick={() => {
              change({ photos: { ...project.photos, [slot]: undefined } })
              setMessage('')
            }}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {message && <p role="alert">{message}</p>}
      {slot === 'plan' ? (
        <>
          {url ? (
            <FloorPlan {...props} />
          ) : (
            <p>ใช้ภาพแปลนจากด้านบนที่อ่านเส้นได้ชัด เตรียมระยะกว้างและลึกจริงก่อนวาด</p>
          )}
        </>
      ) : (
        <>
          <p className="hd-note">
            ใช้รูปถ่ายหน้าตรง ภาพจะทาบบนด้านที่เลือกตามขนาดบ้านที่ตั้งไว้
            เพิ่มรูปให้ครบทั้งสี่ด้านเพื่อดูรอบบ้าน
          </p>
          {url && (
            <>
              <button className="hd-secondary" onClick={() => view(mode(slot))}>
                ดูรูปบนตัวบ้าน
              </button>
              <h3>มิติของภาพถ่าย</h3>
              <p>
                เปิดครั้งแรกจะดาวน์โหลดโมเดล Depth Anything V2 Small จาก Hugging Face
                {standalone ? ' ประมาณ 27 MB' : ' และตัวประมวลผล รวมประมาณ 42 MB'}{' '}
                เพื่อกะระยะลึกในรูป ไม่ได้วัดขนาดหรือสร้างด้านที่มองไม่เห็น
              </p>
              <button className="hd-action" onClick={() => setDepth(true)}>
                <Box size={16} />
                โหลด AI และดูความลึก 3D
              </button>
              {depth && (
                <Suspense fallback={<p>กำลังเปิดเครื่องมือดูความลึก…</p>}>
                  <PhotoDepth photo={url} onClose={() => setDepth(false)} />
                </Suspense>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
