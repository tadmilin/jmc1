'use client'

import { Maximize, Minus, Plus, X } from 'lucide-react'
import { memo, useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import {
  clamp,
  makeWall,
  opening,
  round,
  type Item,
  type Level,
  type Picked,
  type Point,
  type Project,
} from './design'
import { furniture } from './furniture'

const ink = '#1b304d'

export async function capturePlan() {
  const svg = document.querySelector<SVGSVGElement>('svg[aria-label="ผังพื้นหน่วยเมตร"]')!
  const { width, height } = svg.viewBox.baseVal
  const scale = 2048 / Math.max(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width', String(canvas.width))
  copy.setAttribute('height', String(canvas.height))
  copy.setAttribute('font-family', 'Tahoma, sans-serif')
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }),
  )
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(img, 0, 0)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
const blue = '#2a54df'
const snap = (v: number) => Math.round(v * 20) / 20

type Props = {
  project: Project
  floor: number
  selected: Picked | null
  select: (picked: Picked) => void
  update: (level: Level) => void
  drawing: boolean
  photoOpacity: number
}

const Footprint = memo(function Footprint({ item }: { item: Item }) {
  const { kind, w, d, color } = item
  const x = -w / 2
  const y = -d / 2
  const leaf = kind === 'tree' || kind === 'plant'
  if (leaf || ['coffee', 'lamp', 'toilet'].includes(kind))
    return (
      <>
        <ellipse rx={w / 2} ry={d / 2} fill={color} fillOpacity={leaf ? 0.25 : 0.65} />
        {leaf ? (
          <g transform={`scale(${w} ${d})`} stroke="none" fill={color}>
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${36 * i})`}
                opacity={i % 2 ? 0.55 : 0.87}
                d="M0 0 Q-.16 -.23 0 -.49 Q.13 -.21 0 0Z"
              />
            ))}
          </g>
        ) : (
          <ellipse rx={w * 0.37} ry={d * 0.37} />
        )}
      </>
    )
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={d}
        rx={Math.min(w, d) * 0.08}
        fill={color}
        fillOpacity={kind === 'rug' ? 0.25 : 0.62}
        strokeDasharray={kind === 'rug' ? '.08 .04' : undefined}
      />
      {kind === 'bed' && (
        <>
          {[-1, 1].map((s) => (
            <rect
              key={s}
              x={w * (s * 0.23 - 0.19)}
              y={-d * 0.45}
              rx={w * 0.035}
              width={w * 0.38}
              height={d * 0.21}
              fill="white"
            />
          ))}
          <path d={`M${x} ${-0.17 * d}h${w}M${x} ${0.29 * d}h${w}`} />
        </>
      )}
      {['chair', 'sofa', 'tv', 'car'].includes(kind) && (
        <rect x={x * 0.91} y={y * 0.89} width={w * 0.91} height={d * 0.21} rx={d * 0.05} />
      )}
      {kind === 'sofa' && (
        <path
          d={`M0 ${-d * 0.235}V${d * 0.5}M${x * 0.83} ${-d * 0.235}V${d * 0.5}M${-x * 0.83} ${-d * 0.235}V${d * 0.5}`}
        />
      )}
      {kind === 'cabinet' && <path d={`M0 ${y}v${d}M${x} ${0.38 * d}h${w}`} />}
      {(kind === 'kitchen' || kind === 'sink') && (
        <rect
          x={x * 0.72}
          y={y * 0.61}
          width={w * (kind === 'sink' ? 0.72 : 0.26)}
          height={d * 0.61}
          rx={0.04}
          fill="white"
        />
      )}
      {kind === 'kitchen' &&
        [0.18, 0.34].map((n) => <circle key={n} cx={w * n} r={d * 0.19} fill="white" />)}
    </>
  )
})

export default function Plan({
  project,
  floor,
  selected,
  select,
  update,
  drawing,
  photoOpacity,
}: Props) {
  const { width, depth, yard, photos } = project
  const level = project.levels[floor]!
  const svg = useRef<SVGSVGElement>(null)
  const grid = useId()
  const [{ w, h }, size] = useState({ w: 700, h: 450 })
  const [steps, setSteps] = useState(0)
  const zoom = 1.5 ** steps
  const [pan, setPan] = useState({ x: 0, z: 0 })
  const [start, setStart] = useState<Point>()
  const [end, setEnd] = useState<Point>()
  const drag = useRef<{
    id: number
    from: Point
    offset: Point
    i?: number
    target?: SVGGElement
  } | null>(null)
  const unit =
    Math.max(
      (width + 2 * yard) / w,
      (depth + 2 * yard) / h,
      width / Math.max(1, w - 68),
      depth / Math.max(1, h - 64),
    ) / zoom
  const left = (width - w * unit) / 2 + pan.x
  const top = (depth - h * unit) / 2 + pan.z
  const photo = photos.plan && photoOpacity > 0
  const is = (kind: Picked['kind'], i: number) => selected?.kind === kind && selected.i === i

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width && entry.contentRect.height)
        size({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setStart(undefined)
    if (!drawing) return
    const cancel = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStart(undefined)
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [drawing, floor, width, depth])

  function point(e: PointerEvent) {
    const xy = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    )
    return { x: clamp(snap(xy.x), 0, width), z: clamp(snap(xy.y), 0, depth) }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0) return
    if (drawing) {
      if (level.walls.length >= 150) return
      const p = point(e)
      if (!start) {
        setStart(p)
        setEnd(p)
        return
      }
      if (start.x === p.x && start.z === p.z) return
      const wall = makeWall(start.x / width, start.z / depth, p.x / width, p.z / depth)
      update({ ...level, walls: [...level.walls, wall] })
      select({ kind: 'wall', i: level.walls.length })
      setStart(undefined)
      return
    }
    const target = (e.target as Element).closest<SVGGElement>('[data-item]')
    const i = target ? Number(target.dataset.item) : undefined
    if (i === undefined && zoom === 1) return
    drag.current = {
      id: e.pointerId,
      from: { x: e.clientX, z: e.clientY },
      offset: i === undefined ? pan : level.items[i]!,
      i,
      target: target ?? undefined,
    }
    ;(target ?? (e.target as Element)).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (drawing && start) {
      const p = point(e)
      if (p.x !== end?.x || p.z !== end.z) setEnd(p)
    }
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const x = d.offset.x + (e.clientX - d.from.x) * unit * (d.i === undefined ? -1 : 1)
    const z = d.offset.z + (e.clientY - d.from.z) * unit * (d.i === undefined ? -1 : 1)
    if (d.i === undefined) {
      setPan({
        x: clamp(x, -width / 2 - yard, width / 2 + yard),
        z: clamp(z, -depth / 2 - yard, depth / 2 + yard),
      })
      return
    }
    const item = level.items[d.i]
    if (!item || item !== d.offset) return
    const delta = Math.hypot(e.clientX - d.from.x, e.clientY - d.from.z)
    const p =
      delta < 3 || e.type === 'pointercancel'
        ? item
        : { x: clamp(snap(x), -yard, width + yard), z: clamp(snap(z), -yard, depth + yard) }
    d.target!.setAttribute('transform', `translate(${p.x} ${p.z}) rotate(${item.rotation})`)
    if (e.type === 'pointerup' && (p.x !== item.x || p.z !== item.z)) {
      update({ ...level, items: level.items.map((v, i) => (i === d.i ? { ...v, ...p } : v)) })
      select({ kind: 'item', i: d.i })
    }
  }
  function pick(kind: Picked['kind'], i: number, name: string) {
    if (drawing) return {}
    const choose = () => select({ kind, i })
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': name,
      'aria-pressed': is(kind, i),
      className: 'cursor-pointer hover:opacity-80',
      onClick: choose,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          choose()
        }
      },
    }
  }
  function dimension(length: number) {
    const tick = 5 * unit
    return (
      <g pointerEvents="none" fill={ink}>
        <path
          stroke={ink}
          strokeWidth={unit}
          d={`M0 0h${length}M0 ${-tick}v${tick * 2}M${length} ${-tick}v${tick * 2}`}
        />
        <text x={length / 2} y={4 * unit} fontSize={12 * unit}>
          {round(length)} ม.
        </text>
      </g>
    )
  }
  const distance = start && end ? round(Math.hypot(end.x - start.x, end.z - start.z)) : 0
  const activeWall = selected?.kind === 'wall' && level.walls[selected.i]
  const hint = drawing
    ? level.walls.length >= 150
      ? 'ครบ 150 ผนังแล้ว'
      : start
        ? `เลือกจุดปลาย · ${distance} ม.`
        : 'แตะจุดเริ่มผนัง · ระยะ 5 ซม.'
    : activeWall
      ? `ผนังยาว ${round(opening(activeWall, project).total)} ม.`
      : zoom > 1
        ? 'ลากที่ว่างเพื่อเลื่อนผัง'
        : 'แตะเพื่อเลือก · ลากเพื่อย้ายของ'
  const buttons =
    'grid h-8 w-8 place-items-center rounded-md bg-white text-ink shadow-sm ring-1 ring-slate-200 hover:bg-blue-50 disabled:opacity-40'

  return (
    <div className="absolute inset-x-0 bottom-[72px] top-[60px] flex select-none flex-col">
      <svg
        ref={svg}
        className="min-h-0 w-full flex-1 touch-none"
        aria-label="ผังพื้นหน่วยเมตร"
        viewBox={`${left} ${top} ${w * unit} ${h * unit}`}
        textAnchor="middle"
        fontWeight="600"
        style={{ cursor: drawing ? 'crosshair' : zoom > 1 ? 'grab' : 'default' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => {
          move(e)
          drag.current = null
        }}
        onPointerCancel={(e) => {
          move(e)
          drag.current = null
        }}
      >
        <defs>
          <pattern id={grid} patternUnits="userSpaceOnUse" width={1} height={1}>
            <path d="M1 0H0V1" stroke="#bbc9d9" strokeWidth={unit * 1.6} fill="none" />
          </pattern>
        </defs>
        <rect
          x={-yard}
          y={-yard}
          width={width + 2 * yard}
          height={depth + 2 * yard}
          fill="#edf3f7"
          stroke="#b2c1d0"
          strokeDasharray={`${unit * 5} ${unit * 4}`}
          strokeWidth={unit}
        />
        <rect width={width} height={depth} fill="white" />
        {photo && (
          <image
            href={photos.plan}
            width={width}
            height={depth}
            preserveAspectRatio="none"
            opacity={photoOpacity}
          />
        )}
        {level.rooms.map((r, i) => (
          <rect
            key={i}
            x={r.x * width}
            y={r.z * depth}
            width={(r.x2 - r.x) * width}
            height={(r.z2 - r.z) * depth}
            fill={is('room', i) ? blue : r.color}
            fillOpacity={photo ? 0.09 : 0.2}
            {...pick('room', i, r.name)}
          />
        ))}
        <rect
          x={-yard}
          y={-yard}
          width={width + 2 * yard}
          height={depth + 2 * yard}
          fill={`url(#${grid})`}
          opacity={photo ? 0.3 : 0.58}
          pointerEvents="none"
        />
        {!(drawing && photo) &&
          level.items
            .map((item, i) => ({ item, i }))
            .sort((a, b) => a.item.h - b.item.h)
            .map(({ item, i }) => (
              <g
                key={i}
                transform={`translate(${item.x} ${item.z}) rotate(${item.rotation})`}
                data-item={i}
                fill="none"
                stroke={is('item', i) ? blue : '#53677a'}
                strokeWidth={unit * (is('item', i) ? 2 : 1)}
                {...pick('item', i, furniture[item.kind].label)}
              >
                <Footprint item={item} />
              </g>
            ))}
        {level.walls.map((wall, i) => {
          const { total, width: span, start: a } = opening(wall, project)
          const b = a + span
          const angle =
            (Math.atan2((wall.z2 - wall.z) * depth, (wall.x2 - wall.x) * width) * 180) / Math.PI
          const color = is('wall', i) ? blue : ink
          const thick = Math.max(wall.thick, 2 * unit)
          return (
            <g
              key={i}
              transform={`translate(${wall.x * width} ${wall.z * depth}) rotate(${angle})`}
              {...pick('wall', i, `ผนัง ${i + 1} ยาว ${round(total)} เมตร`)}
            >
              <path
                stroke={color}
                strokeWidth={thick}
                strokeLinecap="square"
                d={`M0 0H${a}M${b} 0H${total}`}
              />
              {span > 0 &&
                (wall.opening === 'door' ? (
                  <path
                    d={`M${a} 0v${span} A${span} ${span} 0 0 0 ${b} 0`}
                    fill="none"
                    stroke={color}
                    strokeWidth={unit * 1.3}
                  />
                ) : (
                  <rect
                    x={a}
                    y={-thick * 0.35}
                    width={span}
                    height={thick * 0.7}
                    fill="#b2e3fc"
                    stroke={color}
                    strokeWidth={unit}
                  />
                ))}
              <path
                stroke="transparent"
                strokeWidth={Math.max(thick, 16 * unit)}
                d={`M0 0H${total}`}
              />
            </g>
          )
        })}
        <g
          stroke="white"
          strokeWidth={unit * 3}
          paintOrder="stroke"
          fill={ink}
          pointerEvents="none"
        >
          {level.rooms.map((r, i) => {
            const rw = (r.x2 - r.x) * width,
              rd = (r.z2 - r.z) * depth
            if (rw < unit * 60 || rd < unit * 36 || photo) return null
            const chars = Math.floor((rw / unit - 6) / 7.25)
            const label = r.name.length > chars ? r.name.slice(0, chars - 1) + '…' : r.name
            return (
              <text
                key={i}
                x={((r.x + r.x2) * width) / 2}
                y={((r.z + r.z2) * depth) / 2 - unit * 2}
                fill={is('room', i) ? blue : ink}
                fontSize={(rw / unit < 95 ? 11 : 13) * unit}
              >
                {label}
                <tspan x={((r.x + r.x2) * width) / 2} dy={15 * unit} fontSize={11 * unit}>
                  {round(rw * rd)} ตร.ม.
                </tspan>
              </text>
            )
          })}
          <g transform={`translate(0 ${-19 * unit})`}>{dimension(width)}</g>
          <g transform={`translate(${-19 * unit} ${depth}) rotate(-90)`}>{dimension(depth)}</g>
        </g>
        {drawing && start && end && (
          <g stroke={blue} fill="white" strokeWidth={unit * 2} pointerEvents="none">
            <line
              x1={start.x}
              y1={start.z}
              x2={end.x}
              y2={end.z}
              strokeDasharray={`${5 * unit} ${3 * unit}`}
            />
            <circle cx={start.x} cy={start.z} r={unit * 5} />
            <circle cx={end.x} cy={end.z} r={unit * 3} />
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute right-3 top-1 flex flex-col items-center gap-0.5 text-xs text-ink">
        เหนือ
        <svg viewBox="-14 -14 28 28" width="28" height="28" aria-hidden="true">
          <circle r="14" fill="#fff" />
          <g transform={`rotate(${180 - project.bearing})`}>
            <path fill={blue} d="M0 -12L5 6 0 3 -5 6Z" />
            <path fill={ink} d="M0 -12V3L-5 6Z" />
          </g>
        </svg>
      </div>
      <div className="flex items-center justify-between gap-1 px-3 py-1 text-xs font-medium text-ink">
        <span className="flex min-h-8 items-center gap-1 rounded-lg bg-white/90 px-2">
          {hint}
          {start && (
            <button
              className={buttons}
              aria-label="ยกเลิกจุดแรก"
              onClick={() => setStart(undefined)}
            >
              <X size={15} />
            </button>
          )}
        </span>
        <div className="flex gap-1">
          <button
            className={buttons}
            aria-label="ย่อผัง"
            disabled={steps === 0}
            onClick={() => {
              if (steps === 1) setPan({ x: 0, z: 0 })
              setSteps(steps - 1)
            }}
          >
            <Minus size={15} />
          </button>
          <button
            className={buttons}
            aria-label="แสดงผังทั้งหมด"
            onClick={() => {
              setPan({ x: 0, z: 0 })
              setSteps(0)
            }}
          >
            <Maximize size={15} />
          </button>
          <button
            className={buttons}
            aria-label="ขยายผัง"
            disabled={steps === 5}
            onClick={() => setSteps(steps + 1)}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
