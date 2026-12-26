'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Armchair,
  Box,
  Camera,
  Download,
  Expand,
  FileUp,
  Footprints,
  House,
  Images,
  LayoutPanelTop,
  MapPin,
  Minus,
  PanelsTopLeft,
  Pause,
  PencilRuler,
  Play,
  Plus,
  Redo2,
  Scan,
  Share2,
  Sun,
  Sunrise,
  Sunset,
  Undo2,
  Wallet,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Minimize,
} from 'lucide-react'
import { site } from '@/content/site'
import { BrandMark, LineIcon } from '@/components/site/icons'
import {
  example,
  projectSchema,
  type Level,
  type Project,
  type Picked,
  type View,
  type Point,
} from './design'
import Controls from './Controls'
import Plan, { capturePlan } from './Plan'
import Photos from './Photos'
import LocationPanel from './LocationPanel'
import Solar from './SolarPanel'
import { sunVector } from './solar'
import { makeViewport } from './viewport'
import { downloadFile, readDesign, safeName, type CameraState } from './delivery'
import ShareDesign from './ShareDesign'

const tabs = [
  ['home', 'บ้าน', House],
  ['room', 'ห้อง', PanelsTopLeft],
  ['wall', 'ผนัง', PencilRuler],
  ['item', 'ตกแต่ง', Armchair],
  ['photo', 'รูปจริง', Images],
  ['map', 'ที่ตั้ง', MapPin],
  ['solar', 'โซลาร์', Sun],
  ['cost', 'งบรวม', Wallet],
] as const
type Tab = (typeof tabs)[number][0]
const views = [
  ['plan', 'แปลน', LayoutPanelTop],
  ['frame', 'โครง', Box],
  ['inside', 'ภายใน', PanelsTopLeft],
  ['outside', 'ภายนอก', House],
  ['walk', 'เดินชม', Footprints],
] as const
function download(href: string, file: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = file
  link.click()
}
const thaiToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
type Props = { template?: () => string; initial?: ReturnType<typeof readDesign> }
export default function Designer({ template, initial }: Props) {
  const camera = initial?.camera
  const [sharing, setSharing] = useState(false)
  const [history, setHistory] = useState(() => ({
    past: [] as Project[],
    present: initial?.project ?? example(),
    future: [] as Project[],
  }))
  const p = history.present
  const [level, setLevel] = useState(camera?.floor ?? 0),
    floor = Math.min(level, p.levels.length - 1),
    l = p.levels[floor]!
  const [tab, setTab] = useState<Tab>('home')
  const [view, setView] = useState<View>(camera?.view ?? 'inside')
  const [selected, setPick] = useState<Picked | null>(
    camera?.view === 'walk' ? { kind: 'room', i: camera.room } : null,
  )
  const [room, setRoom] = useState(camera?.room ?? 0)
  const [drawing, setDrawing] = useState(false)
  const [date, setDate] = useState(camera?.date ?? thaiToday)
  const [hour, setHour] = useState(camera?.hour ?? 15)
  const [playing, setPlaying] = useState(false)
  const [fullWalls, setFullWalls] = useState(camera?.fullWalls ?? false)
  const [opacity, setOpacity] = useState(0.65)
  const [hidden, setHidden] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState(
    initial ? 'เปิดแบบแล้ว ลากเพื่อหมุน แตะห้องหรือสิ่งของเพื่อแก้ไข' : '',
  )
  const current: CameraState = {
    date,
    hour,
    floor,
    view,
    room: l.rooms[room] ? room : 0,
    fullWalls,
  }
  const [saved, setSaved] = useState(p)
  const canvas = useRef<HTMLCanvasElement>(null),
    north = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const stage = useRef<ReturnType<typeof makeViewport> | null>(null)
  const openFile = useRef<HTMLInputElement>(null)
  const sun = sunVector(p.lat, p.lng, date, hour, p.bearing)
  const minutes = Math.round(hour * 60)
  const clock =
    String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
  const change = useCallback(
    (patch: Partial<Project>) =>
      setHistory((prev) => ({
        past: [...prev.past.slice(-31), prev.present],
        present: { ...prev.present, ...patch },
        future: [],
      })),
    [],
  )
  function update(next: Level) {
    change({ levels: p.levels.map((v, i) => (i === floor ? next : v)) })
  }
  function setFloor(n: number) {
    setLevel(n)
    setPick(null)
    setRoom(0)
    setDrawing(false)
  }
  function travel(back: boolean) {
    setHistory((prev) => {
      const { past, present, future } = prev
      if (back && past.length)
        return { past: past.slice(0, -1), present: past.at(-1)!, future: [present, ...future] }
      if (!back && future.length)
        return { past: [...past, present], present: future[0]!, future: future.slice(1) }
      return prev
    })
    setPick(null)
    setRoom(0)
    setDrawing(false)
  }
  function choose(v: View) {
    setView(failed ? 'plan' : v)
    setDrawing(false)
    if (v === 'plan') setPlaying(false)
  }
  function select(pick: Picked | null) {
    setPick(pick)
    if (!pick) return
    if (pick.kind === 'room') {
      setRoom(pick.i)
      if (tab === 'item') return
    }
    if (pick.kind === 'item') {
      const item = l.items[pick.i]
      if (item) {
        const ri = l.rooms.findIndex(
          (r) =>
            item.x >= r.x * p.width &&
            item.x <= r.x2 * p.width &&
            item.z >= r.z * p.depth &&
            item.z <= r.z2 * p.depth,
        )
        if (ri >= 0) setRoom(ri)
      }
    }
    setTab(pick.kind)
    if (pick.kind !== 'wall') setDrawing(false)
    if (view === 'walk' && pick.kind === 'room') return
    if (tab !== pick.kind || pick.kind === 'item') panel.current?.scrollTo(0, 0)
  }
  function go(t: Tab) {
    setTab(t)
    setHidden(false)
    setDrawing(false)
    panel.current?.scrollTo(0, 0)
    if (t === 'solar') choose('outside')
    if (t === 'wall') {
      choose('plan')
      setPick(l.walls.length ? { kind: 'wall', i: 0 } : null)
    }
    if (t === 'room') {
      choose('inside')
      setPick({ kind: 'room', i: room })
    }
    if (t === 'item') {
      if (view !== 'plan') choose('inside')
      setPick(null)
    }
    if (t === 'home') setPick(null)
  }
  const actions = useRef({ select, move: (_i: number, _to: Point) => {} })
  actions.current = {
    select,
    move: (i, to) =>
      update({ ...l, items: l.items.map((item, j) => (i === j ? { ...item, ...to } : item)) }),
  }
  useEffect(() => {
    try {
      stage.current = makeViewport(
        canvas.current!,
        north.current!,
        (sel) => actions.current.select(sel),
        (i, pt) => actions.current.move(i, pt),
      )
    } catch {
      setFailed(true)
      setView('plan')
    }
    return () => {
      stage.current?.destroy()
      stage.current = null
    }
  }, [])
  useEffect(() => {
    if (view !== 'plan') stage.current?.update(p, floor, view, selected, fullWalls)
  }, [p, view, floor, selected, fullWalls])
  useEffect(() => {
    if (view !== 'plan') stage.current?.light(date, hour)
  }, [
    date,
    hour,
    p.lat,
    p.lng,
    p.bearing,
    p.width,
    p.depth,
    p.yard,
    p.height,
    p.levels.length,
    p.solar.neighbor,
    view,
  ])
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(
      () => setHour((h) => (h >= 18.95 || h < 5 ? 5 : Math.round(h * 60 + 5) / 60)),
      100,
    )
    return () => clearInterval(timer)
  }, [playing])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (saved === p) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [p, saved])
  function save() {
    if (!projectSchema.safeParse(p).success) {
      setNotice('ข้อมูลแบบไม่สมบูรณ์ โปรดตรวจขนาดและรายการที่เพิ่งแก้ไข')
      return
    }
    downloadFile(
      new File([JSON.stringify({ ...p, camera: current })], safeName(p.name) + '.jmc.json', {
        type: 'application/json',
      }),
    )
    setSaved(p)
    setNotice('ดาวน์โหลดไฟล์แบบแล้ว เก็บไว้เปิดแก้ไขครั้งต่อไป')
  }
  async function load(file: File) {
    try {
      if (file.size > 16 * 1024 * 1024) throw Error()
      const { project, camera } = readDesign(await file.text())
      if (p !== saved && !confirm('เปิดไฟล์แทนแบบปัจจุบัน? คุณยังย้อนกลับได้')) return
      setHistory((prev) => ({
        past: [...prev.past.slice(-31), prev.present],
        present: project,
        future: [],
      }))
      setSaved(project)
      setFloor(camera?.floor ?? 0)
      setRoom(camera?.room ?? 0)
      if (camera?.view === 'walk') setPick({ kind: 'room', i: camera.room })
      setDate(camera?.date ?? thaiToday())
      setHour(camera?.hour ?? 15)
      setFullWalls(camera?.fullWalls ?? false)
      setPlaying(false)
      setTab('home')
      choose(camera?.view ?? 'inside')
      setNotice('เปิดแบบเรียบร้อย')
    } catch {
      setNotice('เปิดไม่ได้ กรุณาเลือกไฟล์แบบ .jmc.json ที่ถูกต้อง ไม่เกิน 16 MB')
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as Element).tagName)
      )
        return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        travel(!e.shiftKey)
      }
      if (e.key === 'Escape') {
        setHidden(false)
        setDrawing(false)
      }
      if (view !== 'walk') return
      const steps: Record<string, [number, number]> = {
        w: [0.32, 0],
        s: [-0.32, 0],
        a: [0, -0.32],
        d: [0, 0.32],
        arrowup: [0.32, 0],
        arrowdown: [-0.32, 0],
        arrowleft: [0, -0.32],
        arrowright: [0, 0.32],
      }
      const delta = steps[e.key.toLowerCase()]
      if (delta) {
        e.preventDefault()
        stage.current?.step(...delta)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [view])
  const draw = () => {
    choose('plan')
    setDrawing(!drawing)
  }
  return (
    <main id="main" className={'hd-app' + (hidden ? ' hd-wide' : '')}>
      <header className="hd-header">
        <a
          href={template ? 'https://' + site.domain + '/' : '/'}
          className="hd-brand"
          title="กลับหน้าร้าน"
          aria-label="กลับหน้าร้าน"
        >
          <BrandMark className="h-9 w-9" />
          <b>JMC</b>
        </a>
        <div className="hd-title">
          <h1>ออกแบบบ้าน 3D</h1>
          <input
            aria-label="ชื่อแบบบ้าน"
            maxLength={60}
            value={p.name}
            onChange={(e) => change({ name: e.target.value })}
          />
        </div>
        <div className="hd-history">
          <button
            title="ย้อนกลับ"
            aria-label="ย้อนกลับ"
            disabled={!history.past.length}
            onClick={() => travel(true)}
          >
            <Undo2 />
          </button>
          <button
            title="ทำซ้ำ"
            aria-label="ทำซ้ำ"
            disabled={!history.future.length}
            onClick={() => travel(false)}
          >
            <Redo2 />
          </button>
        </div>
        <div className="hd-actions">
          <input
            type="file"
            hidden
            ref={openFile}
            accept=".json"
            aria-label="เลือกไฟล์แบบ"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void load(f)
              e.target.value = ''
            }}
          />
          <button
            onClick={() => openFile.current?.click()}
            aria-label="เปิดไฟล์แบบ"
            title="เปิดไฟล์แบบ"
          >
            <FileUp />
            <span>เปิดแบบ</span>
          </button>
          <button
            title="ดาวน์โหลดภาพที่เปิดอยู่"
            aria-label={view === 'plan' ? 'ดาวน์โหลดภาพแปลน' : 'ดาวน์โหลดภาพ 3D'}
            onClick={async () => {
              try {
                const href = view === 'plan' ? await capturePlan() : stage.current?.capture()
                if (href)
                  download(
                    href,
                    safeName(p.name) + (view === 'plan' ? '-ชั้น' + (floor + 1) : '') + '.png',
                  )
              } catch {
                setNotice('บันทึกภาพไม่ได้ กรุณาเปิดมุมมองอีกครั้งแล้วลองใหม่')
              }
            }}
          >
            <Camera />
            <span>บันทึกภาพ</span>
          </button>
          <button
            className="hd-action"
            aria-label="บันทึกแบบ"
            title="บันทึกแบบไว้ในเครื่อง"
            onClick={save}
          >
            <Download />
            <span>บันทึกแบบ</span>
          </button>
          <button
            title="ส่งต่อแบบที่แก้ไขได้"
            aria-label="ส่งต่อแบบ"
            onClick={() => {
              setPlaying(false)
              setSharing(true)
            }}
          >
            <Share2 />
            <span>ส่งต่อ</span>
          </button>
          <a
            href={site.line.addUrl}
            target="_blank"
            rel="noreferrer"
            title="ปรึกษาร้านทาง LINE"
            aria-label="ปรึกษาร้านทาง LINE"
          >
            <LineIcon className="text-line" letterColor="#ffffff" />
          </a>
        </div>
      </header>
      {sharing && (
        <ShareDesign
          project={p}
          camera={current}
          template={template}
          close={() => setSharing(false)}
        />
      )}
      <nav className="hd-tabs" aria-label="เครื่องมือออกแบบ">
        {tabs.map(([id, name, Icon]) => (
          <button key={id} onClick={() => go(id)} aria-pressed={!hidden && tab === id}>
            <Icon strokeWidth={1.8} />
            {name}
          </button>
        ))}
      </nav>
      <aside ref={panel} className="hd-panel" aria-label="ปรับรายละเอียด" hidden={hidden}>
        <div className="hd-section" key={tab}>
          {tab === 'solar' ? (
            <Solar
              solar={p.solar}
              change={(patch) => change({ solar: { ...p.solar, ...patch } })}
              width={p.width}
              depth={p.depth}
              roofBase={p.height * p.levels.length}
              lat={p.lat}
              lng={p.lng}
              bearing={p.bearing}
              date={date}
              hour={hour}
            />
          ) : tab === 'map' ? (
            <LocationPanel
              project={p}
              change={change}
              date={date}
              setDate={setDate}
              hour={hour}
              setHour={setHour}
            />
          ) : tab === 'photo' ? (
            <Photos
              project={p}
              change={change}
              view={choose}
              trace={() => {
                go('wall')
                setDrawing(true)
              }}
              key={floor}
              floor={floor}
              resetSelection={() => setFloor(floor)}
              standalone={!!template}
              opacity={opacity}
              setOpacity={setOpacity}
            />
          ) : (
            <Controls
              p={p}
              floor={floor}
              selected={selected}
              select={select}
              roomIndex={room}
              view={choose}
              update={update}
              change={change}
              setFloor={setFloor}
              tab={tab}
              draw={draw}
              drawing={drawing}
              go={go}
            />
          )}
        </div>
      </aside>
      <section className="hd-stage" data-view={view} aria-label="พื้นที่ออกแบบ">
        <canvas
          className="hd-scene"
          ref={canvas}
          style={{ visibility: view === 'plan' ? 'hidden' : 'visible' }}
          aria-label="ฉากบ้าน 3D ลากเพื่อหมุน จีบเพื่อซูม"
        />
        {view === 'plan' && (
          <Plan
            key={floor}
            project={p}
            floor={floor}
            select={select}
            selected={selected}
            update={update}
            drawing={drawing}
            photoOpacity={opacity}
          />
        )}
        <div className="hd-views" aria-label="มุมมอง">
          {views.map(([v, name, Icon]) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => choose(v)}
              disabled={failed && v !== 'plan'}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
        <button
          className="hd-expand"
          aria-label={hidden ? 'แสดงเครื่องมือ' : 'ขยายพื้นที่ออกแบบ'}
          title={hidden ? 'แสดงเครื่องมือ' : 'ขยายพื้นที่ออกแบบ'}
          onClick={() => setHidden(!hidden)}
        >
          {hidden ? <Minimize /> : <Expand />}
        </button>
        <div className="hd-compass" hidden={view === 'plan'}>
          <div ref={north}>
            <b>N</b>
            <i />
          </div>
        </div>
        {view !== 'walk' && view !== 'plan' && (
          <div className="hd-zooms">
            {view === 'inside' && (
              <button
                title="แสดงผนังเต็มความสูง"
                aria-label="แสดงผนังเต็มความสูง"
                aria-pressed={fullWalls}
                onClick={() => setFullWalls(!fullWalls)}
              >
                <PanelsTopLeft />
              </button>
            )}
            <button aria-label="ซูมเข้า" title="ซูมเข้า" onClick={() => stage.current?.zoom(0.8)}>
              <Plus />
            </button>
            <button aria-label="ซูมออก" title="ซูมออก" onClick={() => stage.current?.zoom(1.25)}>
              <Minus />
            </button>
            <button
              aria-label="จัดมุมกล้องใหม่"
              title="จัดมุมกล้องใหม่"
              onClick={() => stage.current?.fit()}
            >
              <Scan />
            </button>
          </div>
        )}
        {view === 'walk' && (
          <div className="hd-walk">
            {(
              [
                [ArrowUp, 'เดินหน้า', 0.32, 0],
                [ArrowLeft, 'ไปซ้าย', 0, -0.32],
                [ArrowDown, 'ถอยหลัง', -0.32, 0],
                [ArrowRight, 'ไปขวา', 0, 0.32],
              ] as const
            ).map(([Icon, label, x, z]) => (
              <button key={label} aria-label={label} onClick={() => stage.current?.step(x, z)}>
                <Icon />
              </button>
            ))}
          </div>
        )}
        {view !== 'plan' ? (
          <div className="hd-bottom">
            <div className="hd-hint">
              <b>
                {view === 'walk'
                  ? 'ลากมองรอบห้อง · ใช้ WASD เพื่อเดิน'
                  : view === 'frame'
                    ? 'โครงแนวคิด · ดูแนวเสาและคาน'
                    : view === 'outside'
                      ? 'ลากเพื่อหมุน · เลื่อนเพื่อซูม'
                      : selected?.kind === 'item'
                        ? 'ลากชิ้นที่เลือกเพื่อย้าย'
                        : 'ลากเพื่อหมุน · แตะเพื่อแก้ไข'}
              </b>
              <span>
                {p.width} × {p.depth} ม. ·{' '}
                {view === 'outside' || view === 'frame'
                  ? p.levels.length + ' ชั้น'
                  : 'ชั้น ' + (floor + 1)}
              </span>
            </div>
            <div className="hd-time">
              <button
                aria-label={playing ? 'หยุดเวลา' : 'เล่นเงาแดด'}
                title={playing ? 'หยุดเวลา' : 'เล่นเงาแดด 05:00 ถึง 19:00'}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <label className="hd-datetime" title="เลือกวันที่ตามเวลาไทย">
                <Sun size={17} />
                <span>
                  {clock}
                  <small>{date.split('-').reverse().join('/')}</small>
                </span>
                <input
                  aria-label="วันที่จำลอง"
                  type="date"
                  min="1900-01-01"
                  max="2100-12-31"
                  value={date}
                  onChange={(e) => {
                    if (e.target.value && e.target.validity.valid) setDate(e.target.value)
                  }}
                />
              </label>
              <Sunrise size={17} />
              <input
                aria-label="เวลาไทย"
                type="range"
                min={0}
                max={1439}
                value={minutes}
                onChange={(e) => {
                  setPlaying(false)
                  setHour(e.target.valueAsNumber / 60)
                }}
              />
              <Sunset size={17} />
              <span>{sun.altitude > 0 ? Math.round(sun.altitude) + '°' : 'กลางคืน'}</span>
            </div>
          </div>
        ) : (
          <div className="hd-planbar">
            {failed ? (
              'เครื่องนี้ใช้ WebGL 2 ไม่ได้ ยังแก้แปลน 2D ได้'
            ) : (
              <>
                <span>
                  ชั้น {floor + 1} · {p.width} × {p.depth} ม.
                </span>
                <button
                  className="hd-secondary"
                  onClick={() => {
                    setTab('wall')
                    draw()
                  }}
                >
                  {drawing ? 'หยุดวาดผนัง' : 'วาดผนัง'}
                </button>
              </>
            )}
          </div>
        )}
        {notice && (
          <div role="status" className="hd-notice">
            {notice}
          </div>
        )}
      </section>
    </main>
  )
}
