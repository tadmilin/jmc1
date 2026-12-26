import { useState } from 'react'
import {
  ArrowRight,
  Copy,
  DoorOpen,
  Plus,
  PencilRuler,
  RotateCw,
  Trash2,
  Armchair,
  LampFloor,
  Flower2,
  BedDouble,
  Car,
  Tv,
  Refrigerator,
  Table2,
  Bath,
  Columns2,
  RectangleHorizontal,
  PaintBucket,
  TreePalm,
  Sofa,
  Scan,
} from 'lucide-react'
import {
  blank,
  clamp,
  example,
  makeItem,
  opening,
  resizeProject,
  splitRoom,
  styles,
  totals,
  type Project,
  type Level,
  type Room,
  type Wall,
  type Item,
  type View,
  type Picked,
} from './design'
import { furniture, type FurnitureKind } from './furniture'
import { layoutPanels } from './solar'
import { findPlacement, placementWarnings } from './placement'

type FieldProps = {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  on: (value: number) => void
}
function Field({ label, value, min = 0, max = 50, step = 0.1, on }: FieldProps) {
  const precision = min === 0.005 ? 3 : 2
  const displayed = Number(value.toFixed(precision))
  return (
    <label className="hd-field">
      {label}
      <input
        key={value}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        defaultValue={displayed}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault()
            if (e.key === 'Escape') e.currentTarget.value = String(displayed)
            e.currentTarget.blur()
          }
        }}
        onBlur={(e) => {
          const input = e.currentTarget
          const v = Number.isFinite(input.valueAsNumber)
            ? clamp(Number(input.valueAsNumber.toFixed(precision)), min, max)
            : displayed
          input.value = String(v)
          if (v !== displayed) on(v)
        }}
      />
    </label>
  )
}
function Paint({
  label,
  value,
  on,
}: {
  label: string
  value: string
  on: (value: string) => void
}) {
  return (
    <label className="hd-paint">
      <PaintBucket size={15} />
      {label}
      <span>{value.toUpperCase()}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => {
          if (/^#[0-9a-f]{6}$/i.test(e.target.value) && e.target.value !== value) on(e.target.value)
        }}
      />
    </label>
  )
}
const icons = {
  sofa: Sofa,
  bed: BedDouble,
  chair: Armchair,
  tree: TreePalm,
  plant: Flower2,
  table: Table2,
  coffee: Table2,
  lamp: LampFloor,
  cabinet: Columns2,
  kitchen: Refrigerator,
  toilet: Bath,
  sink: Bath,
  rug: RectangleHorizontal,
  tv: Tv,
  car: Car,
}
type Props = {
  p: Project
  floor: number
  change: (patch: Partial<Project>) => void
  update: (l: Level) => void
  setFloor: (n: number) => void
  select: (pick: Picked | null) => void
  selected: Picked | null
  tab: string
  view: (v: View) => void
  draw: () => void
  drawing: boolean
  go: (tab: 'home' | 'room' | 'item' | 'wall') => void
  roomIndex: number
}
const number = (n: number) => n.toLocaleString('th-TH', { maximumFractionDigits: 2 })
export default function Controls({
  p,
  floor,
  change,
  update,
  setFloor,
  select,
  selected,
  tab,
  view,
  draw,
  drawing,
  go,
  roomIndex,
}: Props) {
  const [axis, setAxis] = useState<'x' | 'z'>('x')
  const [percent, setPercent] = useState(50)
  const l = p.levels[floor]!
  const room = l.rooms[roomIndex] ?? l.rooms[0]!
  const roomW = (room.x2 - room.x) * p.width,
    roomD = (room.z2 - room.z) * p.depth
  const i = selected?.i ?? -1
  const wall = selected?.kind === 'wall' ? l.walls[i] : undefined
  const item = selected?.kind === 'item' ? l.items[i] : undefined
  const warnings = item && tab === 'item' ? placementWarnings(p, floor, i) : []
  const paintRoom = (patch: Partial<Room>) =>
    update({ ...l, rooms: l.rooms.map((r) => (r === room ? { ...r, ...patch } : r)) })
  const paintWall = (patch: Partial<Wall>) =>
    update({ ...l, walls: l.walls.map((w) => (w === wall ? { ...w, ...patch } : w)) })
  const paintItem = (patch: Partial<Item>) =>
    update({ ...l, items: l.items.map((v) => (v === item ? { ...v, ...patch } : v)) })
  function addItem(object: Item) {
    update({ ...l, items: [...l.items, findPlacement(p, floor, room, object)] })
    select({ kind: 'item', i: l.items.length })
  }
  function resize(width: number, depth: number) {
    change(resizeProject(p, width, depth))
  }
  function newDesign(kind: 'home' | 'room' | 'example') {
    if (!window.confirm('เริ่มแบบใหม่แทนแบบปัจจุบันบนหน้าจอ? คุณยังย้อนกลับได้')) return
    const defaults = example()
    change(
      kind === 'example'
        ? defaults
        : {
            ...defaults,
            width: kind === 'home' ? 10 : 4,
            depth: kind === 'home' ? 8 : 4,
            yard: kind === 'home' ? 2 : 0,
            levels: [blank()],
            name: kind === 'home' ? 'บ้านหลังใหม่' : 'ห้องใหม่',
            solar: { ...defaults.solar, count: 0 },
          },
    )
    setFloor(0)
    go(kind === 'room' ? 'room' : 'home')
    view(kind === 'home' ? 'frame' : 'inside')
  }
  const roomSelect = (
    <label className="hd-field">
      ห้องที่แก้ไข
      <select
        value={l.rooms.indexOf(room)}
        onChange={(e) => select({ kind: 'room', i: Number(e.target.value) })}
      >
        {l.rooms.map((r, id) => (
          <option value={id} key={id}>
            {r.name} · {number((r.x2 - r.x) * (r.z2 - r.z) * p.width * p.depth)} ตร.ม.
          </option>
        ))}
      </select>
    </label>
  )
  if (tab === 'home')
    return (
      <>
        <div className="flex items-center justify-between">
          <h2>ออกแบบบ้าน</h2>
          <button
            type="button"
            className="px-2 py-1 text-sm font-semibold text-signal underline"
            onClick={() => document.querySelector<HTMLDialogElement>('#hd-guide')?.showModal()}
          >
            วิธีใช้
          </button>
        </div>
        <dialog
          id="hd-guide"
          aria-label="วิธีใช้ออกแบบบ้าน"
          className="m-auto max-h-[88dvh] w-[min(430px,94vw)] overflow-auto rounded-2xl bg-white p-6 text-ink backdrop:bg-ink/50"
        >
          <h2>ลองแต่งบ้านของคุณ</h2>
          <ol className="my-5 list-decimal space-y-3 pl-5 marker:font-bold marker:text-signal">
            <li>
              ลากพื้นว่างเพื่อหมุนภาพ ใช้ล้อเมาส์หรือจีบสองนิ้วเพื่อซูม
              กดปุ่มขยายมุมขวาเพื่อดูเต็มพื้นที่
            </li>
            <li>
              เลือก <b>บ้าน</b> เพื่อใส่ขนาดเป็นเมตร หรือเลือก <b>รูปจริง</b>{' '}
              แล้วใช้แปลนที่ครอปพอดีกับตัวบ้าน
            </li>
            <li>
              แตะพื้นเพื่อเลือกห้อง กด <b>แบ่งห้องพร้อมประตู</b> หรือใช้เมนู <b>ผนัง</b>{' '}
              แล้วแตะสองจุดบนแปลน
            </li>
            <li>
              เลือก <b>ตกแต่ง</b> เพิ่มเฟอร์นิเจอร์ แตะชิ้นที่ต้องการแล้วลากเพื่อย้าย กด{' '}
              <b>เดินชม</b> แล้วใช้ปุ่มลูกศรเพื่อเดิน
            </li>
            <li>
              เลือก <b>ที่ตั้ง</b> ตั้งพิกัดและทิศหน้าบ้าน เลื่อนเวลาเพื่อดูเงา เลือก <b>โซลาร์</b>{' '}
              เพื่อลองแผงและแก้ราคาตัวอย่าง
            </li>
            <li>
              กด <b>บันทึกแบบ</b> ก่อนปิด เก็บไฟล์ .jmc.json ไว้เปิดแก้ต่อ ไฟล์นี้มีรูปและพิกัด
              หากจะแชร์ให้กด <b>ส่งต่อ</b> เพื่อเลือกข้อมูลที่จะให้ผู้รับ
            </li>
          </ol>
          <button
            className="hd-action w-full"
            onClick={(e) => e.currentTarget.closest('dialog')?.close()}
          >
            เริ่มออกแบบ
          </button>
        </dialog>
        <div className="hd-summary">
          <div>
            <strong>{number(p.width * p.depth * p.levels.length)}</strong> ตร.ม.
          </div>
          <span>
            {p.levels.length} ชั้น · {p.levels.reduce((n, v) => n + v.rooms.length, 0)} ห้อง
          </span>
        </div>
        <div className="hd-row">
          <button className="hd-secondary" onClick={() => newDesign('home')}>
            <Plus size={15} />
            สร้างโครง
          </button>
          <button className="hd-secondary" onClick={() => newDesign('room')}>
            <Plus size={15} />
            สร้างห้อง
          </button>
        </div>
        <h3>
          ขนาดอาคาร <small>เมตร</small>
        </h3>
        <div className="hd-row">
          <Field label="กว้าง" value={p.width} min={2} on={(v) => resize(v, p.depth)} />
          <Field label="ลึก" value={p.depth} min={2} on={(v) => resize(p.width, v)} />
          <Field
            label="สูงต่อชั้น"
            value={p.height}
            min={2.2}
            max={6}
            on={(height) => change({ height })}
          />
          <Field label="ลานรอบบ้าน" value={p.yard} max={12} on={(yard) => change({ yard })} />
        </div>
        <div className="hd-row">
          <label className="hd-field">
            ชั้นที่แก้ไข
            <select value={floor} onChange={(e) => setFloor(Number(e.target.value))}>
              {p.levels.map((_, idx) => (
                <option value={idx} key={idx}>
                  ชั้น {idx + 1}
                </option>
              ))}
            </select>
          </label>
          <button
            className="hd-secondary self-end"
            disabled={p.levels.length >= 4}
            onClick={() => {
              change({ levels: [...p.levels, blank()] })
              setFloor(p.levels.length)
              view('inside')
            }}
          >
            <Plus size={15} />
            เพิ่มชั้น
          </button>
        </div>
        {p.levels.length > 1 && (
          <button
            className="hd-remove"
            onClick={() => {
              if (confirm('ลบชั้นที่เลือก รวมผนังและของในชั้นนี้?')) {
                change({ levels: p.levels.filter((_, idx) => idx !== floor) })
                setFloor(0)
              }
            }}
          >
            <Trash2 size={15} />
            ลบชั้นที่เลือก
          </button>
        )}
        <button className="hd-action" onClick={() => go('room')}>
          เข้าไปแต่งห้อง <ArrowRight size={17} />
        </button>
        <h3>สไตล์บ้าน</h3>
        <div className="hd-row">
          {styles.map((style) => (
            <button
              key={style.name}
              className="hd-style"
              aria-pressed={p.style === style.name}
              onClick={() =>
                change({
                  style: style.name,
                  trim: style.trim,
                  roof: style.roof,
                  levels: p.levels.map((l) => ({
                    ...l,
                    walls: l.walls.map((w) => ({ ...w, color: style.wall })),
                    rooms: l.rooms.map((r) => ({ ...r, color: style.floor, finish: style.finish })),
                  })),
                })
              }
            >
              <span>
                {[style.wall, style.floor, style.trim, style.roof].map((color) => (
                  <i key={color} style={{ background: color }} />
                ))}
              </span>
              {style.name}
            </button>
          ))}
        </div>
        <Paint label="วงกบและบัว" value={p.trim} on={(trim) => change({ trim })} />
        <Paint label="หลังคา" value={p.roof} on={(roof) => change({ roof })} />
        <Paint label="พื้นรอบบ้าน" value={p.lawn} on={(lawn) => change({ lawn })} />
        <button className="hd-secondary" onClick={() => newDesign('example')}>
          เปิดบ้านตัวอย่างอีกครั้ง
        </button>
        <p className="hd-note">
          โมเดลแนวคิดสำหรับดูสัดส่วนและจัดพื้นที่ โปรดให้สถาปนิกหรือวิศวกรตรวจแบบก่อนก่อสร้าง
        </p>
      </>
    )
  if (tab === 'room')
    return (
      <>
        <h2>ออกแบบห้อง</h2>
        {roomSelect}
        <div className="hd-summary">
          <div>
            <strong>{number(roomW * roomD)}</strong> ตร.ม.
          </div>
          <span>
            {number(roomW)} × {number(roomD)} ม.
          </span>
        </div>
        <label className="hd-field">
          ชื่อห้อง
          <input
            maxLength={45}
            value={room.name}
            onChange={(e) => paintRoom({ name: e.target.value })}
          />
        </label>
        <label className="hd-field">
          วัสดุปูพื้น
          <select
            value={room.finish}
            onChange={(e) => paintRoom({ finish: e.target.value as Room['finish'] })}
          >
            <option value="wood">ไม้ปูพื้น</option>
            <option value="tile">กระเบื้อง</option>
            <option value="stone">ปูนขัดมัน</option>
          </select>
        </label>
        <Paint label="สีพื้น" value={room.color} on={(color) => paintRoom({ color })} />
        <div className="hd-row">
          <button className="hd-secondary" onClick={() => go('item')}>
            <Armchair size={16} />
            วางของ
          </button>
          <button
            className="hd-action"
            onClick={() => {
              select({ kind: 'room', i: l.rooms.indexOf(room) })
              view('walk')
            }}
          >
            <DoorOpen size={16} />
            เดินชม
          </button>
        </div>
        <h3>แบ่งพื้นที่เป็นสองห้อง</h3>
        <div className="hd-row">
          <button className="hd-secondary" aria-pressed={axis === 'x'} onClick={() => setAxis('x')}>
            ซ้าย / ขวา
          </button>
          <button className="hd-secondary" aria-pressed={axis === 'z'} onClick={() => setAxis('z')}>
            หลัง / หน้า
          </button>
        </div>
        <label className="hd-field">
          ตำแหน่งผนัง {number(((axis === 'x' ? roomW : roomD) * percent) / 100)} ม. · {percent}%{' '}
          <input
            type="range"
            value={percent}
            min="10"
            max="90"
            onChange={(e) => setPercent(e.target.valueAsNumber)}
          />
        </label>
        <button
          className="hd-secondary"
          disabled={
            l.rooms.length >= 40 ||
            l.walls.length >= 150 ||
            (axis === 'x' ? roomW : roomD) * Math.min(percent, 100 - percent) < 80
          }
          onClick={() => {
            update(splitRoom(l, l.rooms.indexOf(room), axis, percent / 100))
            select({ kind: 'room', i: l.rooms.length })
            view('inside')
          }}
        >
          <Columns2 size={16} />
          แบ่งห้องพร้อมประตู
        </button>
        <p className="hd-note">
          เผื่อระยะแต่ละด้านอย่างน้อย 0.8 ม. เมื่อแบ่งแล้วตรวจตำแหน่งเฟอร์นิเจอร์และช่องเปิดในแปลน
        </p>
      </>
    )
  if (tab === 'wall')
    return (
      <>
        <h2>ผนังและช่องเปิด</h2>
        <button className="hd-action" disabled={l.walls.length >= 150 && !drawing} onClick={draw}>
          <PencilRuler size={17} />
          {drawing ? 'หยุดวาดผนัง' : 'วาดผนังบนแปลน'}
        </button>
        <p>
          {drawing
            ? 'แตะจุดเริ่มและจุดสิ้นสุดบนแปลน'
            : 'เลือกผนังในภาพหรือจากรายการ ปรับจุดปลายได้ทั้งแนวตรงและแนวเฉียง'}
        </p>
        <label className="hd-field">
          ผนังชั้น {floor + 1}
          <select
            value={wall ? i : -1}
            onChange={(e) => select({ kind: 'wall', i: Number(e.target.value) })}
          >
            <option value="-1" disabled>
              เลือกผนัง
            </option>
            {l.walls.map((w, j) => (
              <option key={j} value={j}>
                ผนัง {j + 1} · {number(opening(w, p).total)} ม.
              </option>
            ))}
          </select>
        </label>
        {wall && (
          <>
            <Paint label="สีผนัง" value={wall.color} on={(color) => paintWall({ color })} />
            <button
              className="hd-secondary"
              onClick={() =>
                update({ ...l, walls: l.walls.map((w) => ({ ...w, color: wall.color })) })
              }
            >
              ใช้สีนี้กับผนังทั้งชั้น
            </button>
            <div className="hd-row">
              <Field
                label="หนา (ม.)"
                min={0.06}
                max={0.5}
                step={0.01}
                value={wall.thick}
                on={(thick) => paintWall({ thick })}
              />
              <Field
                label="สูง (ม.)"
                min={0.2}
                max={p.height}
                value={wall.height || p.height}
                on={(height) => paintWall({ height: height === p.height ? 0 : height })}
              />
            </div>
            <label className="hd-field">
              ช่องเปิด
              <select
                value={wall.opening}
                onChange={(e) => paintWall({ opening: e.target.value as Wall['opening'] })}
              >
                <option value="none">ผนังทึบ</option>
                <option value="door">ประตูไม้</option>
                <option value="window">หน้าต่าง</option>
                <option value="glass">ประตูกระจก</option>
              </select>
            </label>
            {wall.opening !== 'none' && (
              <>
                <Field
                  label="ความกว้างช่อง (ม.)"
                  value={opening(wall, p).width}
                  min={0.05}
                  max={Math.max(0.05, opening(wall, p).total - 0.2)}
                  on={(span) => paintWall({ span })}
                />
                <label className="hd-field">
                  เลื่อนช่องเปิด
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={wall.position}
                    onChange={(e) => paintWall({ position: e.target.valueAsNumber })}
                  />
                </label>
              </>
            )}
            <h3>
              จุดปลายวัดจากมุมซ้ายบน <small>เมตร</small>
            </h3>
            <div className="hd-row">
              {(['x', 'z', 'x2', 'z2'] as const).map((key, j) => {
                const length = key[0] === 'x' ? p.width : p.depth
                return (
                  <Field
                    key={key}
                    label={['เริ่ม X', 'เริ่ม Z', 'จบ X', 'จบ Z'][j]!}
                    value={wall[key] * length}
                    max={length}
                    on={(v) => paintWall({ [key]: v / length })}
                  />
                )
              })}
            </div>
            <button
              className="hd-remove"
              onClick={() => {
                update({ ...l, walls: l.walls.filter((w) => w !== wall) })
                select(null)
              }}
            >
              <Trash2 size={15} />
              ลบผนัง
            </button>
            <p className="hd-note">
              แนวผนังแก้ได้อิสระ พื้นที่และชื่อห้องยังคงเดิม แบ่งพื้นที่ได้ที่เมนูห้อง
            </p>
          </>
        )}
      </>
    )
  if (tab === 'item')
    return (
      <>
        <h2>เฟอร์นิเจอร์</h2>
        {item ? (
          <>
            <div className="hd-summary">
              <b>{furniture[item.kind].label}</b>
              <button onClick={() => select(null)}>เลือกชิ้นอื่น</button>
            </div>
            <p role="status" style={{ minHeight: '3.3em' }}>
              {warnings.length > 0 ? (
                <strong style={{ color: '#914414' }}>
                  {warnings[0]}
                  {warnings.length > 1 && ` และอีก ${warnings.length - 1} จุด`} ·
                  ลากเพื่อย้ายหรือแก้ขนาดได้
                </strong>
              ) : (
                'ลากเพื่อย้าย หรือระบุพิกัดจากมุมซ้ายบนของแปลน'
              )}
              {item.kind === 'tree' && ' ตรวจเฉพาะโคนต้น'}
            </p>
            <Paint label="สีหลัก" value={item.color} on={(color) => paintItem({ color })} />
            <div className="hd-row">
              {(['x', 'z', 'w', 'd', 'h', 'price'] as const).map((key, j) => {
                const pos = key === 'x' || key === 'z'
                return (
                  <Field
                    key={key}
                    label={
                      ['X (ม.)', 'Z (ม.)', 'กว้าง (ม.)', 'ลึก (ม.)', 'สูง (ม.)', 'ราคา (บาท)'][j]!
                    }
                    value={item[key]}
                    min={pos ? -p.yard : key === 'price' ? 0 : key === 'h' ? 0.005 : 0.05}
                    max={
                      pos ? (key === 'x' ? p.width : p.depth) + p.yard : key === 'price' ? 1e8 : 50
                    }
                    step={pos ? 0.05 : key === 'price' ? 100 : 0.1}
                    on={(v) => paintItem({ [key]: v })}
                  />
                )
              })}
            </div>
            <label className="hd-field">
              หมุน {item.rotation}°
              <input
                type="range"
                value={item.rotation}
                min={0}
                max={360}
                onChange={(e) => paintItem({ rotation: e.target.valueAsNumber })}
              />
            </label>
            <div className="flex gap-2">
              <button
                className="hd-secondary flex-1"
                onClick={() => paintItem({ rotation: (item.rotation + 90) % 360 })}
              >
                <RotateCw size={15} />
                90°
              </button>
              <button
                className="hd-secondary flex-1"
                disabled={l.items.length >= 200}
                onClick={() => addItem({ ...item })}
              >
                <Copy size={15} />
                คัดลอก
              </button>
              <button
                className="hd-secondary"
                aria-label="ลบเฟอร์นิเจอร์"
                onClick={() => {
                  update({ ...l, items: l.items.filter((v) => v !== item) })
                  select(null)
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </>
        ) : (
          roomSelect
        )}
        <h3>เพิ่มใน{room.name}</h3>
        <div className="hd-catalog">
          {(Object.keys(furniture) as FurnitureKind[]).map((kind) => {
            const meta = furniture[kind],
              Icon = icons[kind]
            return (
              <button
                key={kind}
                disabled={l.items.length >= 200}
                onClick={() =>
                  addItem(
                    makeItem(
                      kind,
                      ((room.x + room.x2) * p.width) / 2,
                      ((room.z + room.z2) * p.depth) / 2,
                    ),
                  )
                }
              >
                <Icon size={24} strokeWidth={1.7} />
                {meta.label}
                <small>
                  {meta.w} × {meta.d}
                </small>
              </button>
            )
          })}
        </div>
        <label className="hd-field">
          รายการทั้งชั้น ({l.items.length})
          <select
            value={item ? i : -1}
            onChange={(e) => select({ kind: 'item', i: Number(e.target.value) })}
          >
            <option value="-1" disabled>
              เลือกชิ้นที่ต้องการ
            </option>
            {l.items.map((m, j) => (
              <option key={j} value={j}>
                {j + 1} · {furniture[m.kind].label}
              </option>
            ))}
          </select>
        </label>
      </>
    )
  const { floor: area, wall: surface, items, base } = totals(p)
  const { panels, roofArea, cost: solar } = layoutPanels(p.width, p.depth, p.solar)
  const count = panels.length
  return (
    <>
      <h2>งบประมาณ</h2>
      <div className="hd-summary">
        <Scan size={20} />
        <div>
          <strong>{number(base + solar)}</strong> บาท
        </div>
      </div>
      <p>รวมเฉพาะตัวเลขที่ตั้งไว้และค่าโซลาร์ตัวอย่าง แก้ราคาให้ตรงกับใบเสนอราคาก่อนตัดสินใจ</p>
      <h3>ปริมาณจากแบบ</h3>
      <dl className="hd-values">
        {[
          ['พื้นที่ทุกชั้น', area],
          ['ผนังด้านเดียวหักช่องเปิด', surface],
          ['พื้นที่ลาดหลังคาไม่รวมชายคา', roofArea],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{number(Number(v))} ตร.ม.</dd>
          </div>
        ))}
      </dl>
      <Field
        label="ค่าก่อสร้างรวมต่อ ตร.ม. (บาท)"
        value={p.buildPrice}
        max={1e8}
        step={100}
        on={(buildPrice) => change({ buildPrice })}
      />
      <Field
        label="ค่าใช้จ่ายอื่น (บาท)"
        value={p.extra}
        max={1e8}
        step={100}
        on={(extra) => change({ extra })}
      />
      <dl className="hd-values">
        <div>
          <dt>ก่อสร้าง</dt>
          <dd>{number(p.buildPrice * area)} บาท</dd>
        </div>
        <div>
          <dt>ของที่ใส่ราคาแล้ว</dt>
          <dd>{number(items)} บาท</dd>
        </div>
        <div>
          <dt>โซลาร์ {count} แผง</dt>
          <dd>{number(solar)} บาท</dd>
        </div>
      </dl>
      <p className="hd-note">
        ยังไม่ใส่ราคา {p.levels.flatMap((l) => l.items).filter((m) => m.price === 0).length} ชิ้น
        เลือกของแต่ละชิ้นเพื่อตั้งราคา งบไม่รวมค่าบำรุงรักษารายปี
      </p>
    </>
  )
}
