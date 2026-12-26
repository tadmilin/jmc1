'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Crosshair, ImagePlus, ScanLine, SwatchBook, X } from 'lucide-react'
import { LineIcon } from '@/components/site/icons'
import { lineMessageUrl } from '@/content/site'
import {
  closestColors,
  Deck,
  decks,
  findCode,
  hexOf,
  RGB,
  samplePatch,
  whiteBalance,
} from '@/utils/toa-color'
import { acceptImages, readLabel, readPhoto } from './photo'

const center = { x: 0.5, y: 0.5 }
type Point = typeof center

function Upload({
  title,
  busy,
  onFile,
}: {
  title: string
  busy: boolean
  onFile: (file: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept={acceptImages}
        aria-label={title}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
      <button
        type="button"
        className="btn btn-signal rounded-xl"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <ImagePlus size={19} />
        {busy ? 'กำลังอ่านรูป…' : title}
      </button>
    </>
  )
}

function AskShop({
  code,
  deck,
  source,
}: {
  code: string
  deck: 'world' | 'expert'
  source: string
}) {
  return (
    <a
      className="btn btn-line w-full rounded-xl"
      href={lineMessageUrl(
        `ขอเช็กสี TOA ${decks[deck]} รหัส ${code} (${source}) อยากเทียบกับพัดสีจริงก่อนผสม`,
      )}
      target="_blank"
      rel="noopener noreferrer"
    >
      <LineIcon className="size-5" /> ถามร้านเรื่องสี {code}
    </a>
  )
}

function LabelReader() {
  const [value, setValue] = useState('')
  const [candidates, setCandidates] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const color = findCode(value)
  async function scan(file: File) {
    setValue('')
    setCandidates([])
    setMessage('')
    setBusy(true)
    try {
      const { canvas } = await readPhoto(file)
      const codes = await readLabel(canvas).catch(() => {
        throw Error('อ่านฉลากไม่ได้ ลองพิมพ์รหัสที่เห็นบนถังแทน')
      })
      setCandidates(codes)
      setMessage(
        codes.length
          ? 'ตรวจตัวอักษรและตัวเลขกับฉลาก แล้วเลือกรหัสที่ตรงกัน'
          : 'ไม่พบรหัสชัดเจน ลองครอปเฉพาะรหัสหรือพิมพ์เอง',
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'อ่านรูปไม่ได้ ลองพิมพ์รหัสเอง')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-6 rounded-2xl border border-hairline bg-white p-5 sm:p-8 lg:grid-cols-2">
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">มีฉลากหรือใบสั่งผสมสีอยู่แล้ว</h2>
        <p className="leading-7 text-stone-600">
          ถ่ายตรง ๆ ให้เห็นเฉพาะรหัส TOA หลีกเลี่ยงบาร์โค้ดและเลขล็อต
          โปรแกรมอาจอ่านตัวเลขอื่นเป็นรหัสสีได้
        </p>
        <Upload title="เลือกรูปฉลาก" busy={busy} onFile={scan} />
        <div role="status" className="text-sm font-medium">
          {busy ? 'กำลังอ่านตัวอักษรในเครื่อง ครั้งแรกอาจใช้เวลาสักครู่' : message}
        </div>
        {candidates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {candidates.map((code) => (
              <button
                type="button"
                key={code}
                className="btn btn-ghost font-mono"
                onClick={() => setValue(code)}
              >
                {code}
              </button>
            ))}
          </div>
        )}
        <label className="block font-semibold" htmlFor="toa-code">
          พิมพ์รหัส TOA
        </label>
        <input
          id="toa-code"
          className="w-full rounded-xl border border-stone-300 px-4 py-3 text-lg"
          value={value}
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
          maxLength={18}
          placeholder="เช่น 8476 หรือ Y0001"
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <div aria-live="polite" className="flex min-h-52 flex-col justify-center gap-4">
        {color ? (
          <>
            <div
              className="min-h-40 flex-1 rounded-xl ring-1 ring-inset ring-black/10"
              style={{ backgroundColor: color.hex }}
            />
            <div>
              <p className="font-mono text-2xl font-semibold">
                {color.code} · {color.hex}
              </p>
              <p className="mt-1 text-sm text-stone-600">
                TOA {decks[color.deck]} · ตรวจชื่อพัดสีและรหัสก่อนสั่ง
              </p>
            </div>
            <AskShop {...color} source="ค้นจากรหัส" />
          </>
        ) : (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 rounded-xl bg-paper p-6 text-center text-stone-600">
            <SwatchBook size={42} strokeWidth={1.4} />
            <p>
              {value.trim()
                ? 'ไม่พบรหัสนี้ในพัดสีทั้งสองรุ่น ตรวจอักษรนำหน้าและเลข 4 หลักอีกครั้ง'
                : 'เลือกรหัสจากฉลากหรือพิมพ์รหัสเพื่อดูเฉดสี'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function readPoint(ctx: CanvasRenderingContext2D, point: Point) {
  const { width, height } = ctx.canvas
  const radius = Math.max(2, Math.round(Math.min(width, height) * 0.018))
  const size = 2 * radius + 1
  const x = Math.min(width - size, Math.max(0, Math.round(point.x * (width - 1)) - radius))
  const y = Math.min(height - size, Math.max(0, Math.round(point.y * (height - 1)) - radius))
  return samplePatch(ctx.getImageData(x, y, size, size).data)
}

function Matches({
  rgb,
  choices,
  example,
}: {
  rgb: RGB
  choices: ReturnType<typeof closestColors>
  example: boolean
}) {
  const [index, setIndex] = useState(0)
  const choice = choices[index]!
  const warning =
    choices[0]!.distance > 6
      ? 'ยังห่างจากพัดสี ลองถ่ายใหม่ในแสงธรรมชาติ'
      : choices[1]!.distance - choices[0]!.distance < 0.5
        ? 'มีหลายเฉดใกล้กันมาก ควรเทียบแผ่นสีจริง'
        : 'แสงและหน้าจอทำให้สีเพี้ยนได้ ตรวจแผ่นสีจริงก่อนผสม'
  return (
    <>
      <div className="mt-4 grid grid-cols-2 text-sm">
        <div
          className="h-20 rounded-l-xl ring-1 ring-inset ring-black/5"
          style={{ backgroundColor: hexOf(rgb) }}
        />
        <div
          className="h-20 rounded-r-xl ring-1 ring-inset ring-black/5"
          style={{ backgroundColor: choice.hex }}
        />
        <div className="pt-2">
          สีจากภาพ <span className="block font-mono text-xs sm:inline">{hexOf(rgb)}</span>
        </div>
        <div className="pt-2 text-right">
          TOA {choice.code} <span className="block font-mono text-xs sm:inline">{choice.hex}</span>
        </div>
      </div>
      <div className="my-4 space-y-2">
        {choices.map(({ code, hex, deck, distance }, i) => (
          <button
            type="button"
            key={code}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className="flex w-full items-center gap-3 rounded-xl border border-hairline p-2 text-left aria-pressed:border-signal aria-pressed:ring-1 aria-pressed:ring-signal"
          >
            <span
              className="size-11 shrink-0 rounded-lg ring-1 ring-inset ring-black/10"
              style={{ backgroundColor: hex }}
            />
            <span className="mr-auto">
              <strong className="block font-mono text-base">{code}</strong>
              <span className="block text-xs text-stone-600">{decks[deck]}</span>
            </span>
            <span className="whitespace-nowrap font-mono text-xs">ΔE {distance.toFixed(2)}</span>
            {i === index ? (
              <Check size={18} className="shrink-0 text-signal" />
            ) : (
              <span className="w-[18px] shrink-0" />
            )}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mb-4 text-sm leading-6 text-stone-600">
        <span className="sr-only">ใกล้สีในภาพที่สุด {choices[0]!.code} </span>
        {warning}
      </div>
      <AskShop {...choice} source={example ? 'เทียบรูปตัวอย่าง' : 'เฉดใกล้เคียงจากภาพ'} />
    </>
  )
}

function WallPhoto() {
  const [ctx, setCtx] = useState<CanvasRenderingContext2D>()
  const [file, setFile] = useState<File>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [point, setPoint] = useState(center)
  const [gray, setGray] = useState<Point>()
  const [calibrating, setCalibrating] = useState(false)
  const [deck, setDeck] = useState<Deck>('all')
  const surface = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let active = true
    setBusy(true)
    setCtx(undefined)
    setError('')
    setPoint(center)
    setGray(undefined)
    setCalibrating(false)
    if (surface.current) surface.current.textContent = ''
    readPhoto(file)
      .then((context) => {
        if (!active) return
        context.canvas.className = 'max-h-[55vh] h-auto w-auto max-w-full'
        surface.current?.appendChild(context.canvas)
        setCtx(context)
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'เปิดรูปไม่ได้ ลองเลือกรูปใหม่')
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [file])
  const raw = ctx && readPoint(ctx, point)
  const ref = ctx && gray && readPoint(ctx, gray)
  const rgb =
    Array.isArray(raw) && ref
      ? typeof ref === 'string'
        ? 'เลือกจุดอ้างอิงใหม่บนกระดาษขาวหรือแผ่นเทากลาง'
        : whiteBalance(raw, ref)
      : raw
  const choices = Array.isArray(rgb) ? closestColors(rgb, deck) : []
  function select(p: Point) {
    if (calibrating) {
      setGray(p)
      setCalibrating(false)
    } else setPoint(p)
  }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.45fr_1fr] lg:gap-6">
      <div className="min-w-0">
        <div className="relative flex min-h-40 items-center justify-center overflow-hidden rounded-2xl bg-ink">
          <button
            type="button"
            disabled={!ctx}
            className="relative block max-w-full cursor-crosshair touch-manipulation focus-visible:outline-offset-[-4px]"
            aria-label={
              calibrating ? 'เลือกจุดอ้างอิงสีขาว' : 'เลือกจุดเทียบสี แตะบนภาพหรือใช้ปุ่มลูกศร'
            }
            onClick={(event) => {
              if (!event.detail) {
                select(point)
                return
              }
              const box = event.currentTarget.getBoundingClientRect()
              select({
                x: (event.clientX - box.left) / box.width,
                y: (event.clientY - box.top) / box.height,
              })
            }}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 0.05 : 0.01
              const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0
              const dy = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0
              if (!dx && !dy) return
              event.preventDefault()
              const move = (value: number) => Math.max(0, Math.min(1, value))
              setPoint({ x: move(point.x + dx), y: move(point.y + dy) })
            }}
          >
            <span ref={surface} className="block" />
            {ctx && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white shadow-[0_0_0_1px_#0006,0_2px_8px_#0004]"
                style={{ left: point.x * 100 + '%', top: point.y * 100 + '%' }}
              >
                <span className="size-1.5 rounded-full bg-white shadow-[0_0_0_1px_#0006]" />
              </span>
            )}
            {gray && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded bg-white px-1 font-mono text-xs text-ink shadow"
                style={{ left: gray.x * 100 + '%', top: gray.y * 100 + '%' }}
              >
                WB
              </span>
            )}
          </button>
          {!file && ctx && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-ink/70 px-3 py-1 text-xs text-white">
              รูปตัวอย่าง
            </span>
          )}
          {(busy || error) && (
            <p role="status" className="p-4 text-white">
              {busy ? 'กำลังเปิดรูป…' : error}
            </p>
          )}
        </div>
        {choices[0] && !calibrating && (
          <a
            href="#matches"
            className="mt-2 flex min-h-11 items-center gap-2 text-sm font-semibold lg:hidden"
          >
            <span
              className="size-6 rounded-full ring-1 ring-inset ring-black/10"
              style={{ backgroundColor: choices[0].hex }}
            />
            ใกล้สีในรูป {choices[0].code}
            <span className="ml-auto text-signal">ดูทั้ง 3 เฉด ↓</span>
          </a>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-4">
          <Upload title={file ? 'เลือกรูปใหม่' : 'เลือกรูปผนัง'} busy={busy} onFile={setFile} />
          {ctx && (
            <button
              type="button"
              className="btn btn-ghost rounded-xl px-3 aria-pressed:bg-ink aria-pressed:text-white"
              aria-pressed={calibrating}
              onClick={() => setCalibrating(!calibrating)}
            >
              <Crosshair size={17} />
              {calibrating ? 'ยกเลิก' : gray ? 'เปลี่ยนจุดขาว' : 'ตั้งจุดขาว'}
            </button>
          )}
          {gray && (
            <button
              className="btn px-2 text-sm"
              type="button"
              onClick={() => {
                setGray(undefined)
                setCalibrating(false)
              }}
            >
              ล้างจุดขาว
            </button>
          )}
          {file && (
            <button
              className="btn ml-auto px-2 text-sm"
              type="button"
              onClick={() => setFile(undefined)}
            >
              <X size={16} />
              ล้างรูป
            </button>
          )}
        </div>
        <p className="mt-3 text-sm leading-6 text-stone-600" role="status">
          {calibrating
            ? 'แตะกระดาษขาวหรือการ์ดเทากลางในรูปที่อยู่ใต้แสงเดียวกับผนัง ถ้าไม่มีให้กดยกเลิก'
            : 'แตะบริเวณสีเรียบ เลี่ยงเงาและแสงสะท้อน ตั้งจุดขาวได้เมื่อมีกระดาษขาวในภาพ'}
        </p>
      </div>
      <section
        id="matches"
        aria-label="ผลเทียบสี"
        className="min-w-0 rounded-2xl border border-hairline bg-white p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">สีใกล้เคียงกับภาพ</h2>
          <select
            value={deck}
            aria-label="พัดสี TOA"
            className="min-h-11 max-w-full rounded-lg border border-hairline bg-paper px-2 text-base"
            onChange={(event) => setDeck(event.target.value as Deck)}
          >
            {Object.entries(decks).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        {Array.isArray(rgb) ? (
          <Matches key={rgb.join() + deck} choices={choices} rgb={rgb} example={!file} />
        ) : (
          <p className="my-6" role="status">
            {rgb || 'เลือกรูปและแตะบริเวณที่ต้องการเทียบสี'}
          </p>
        )}
      </section>
    </div>
  )
}

export function ColorMatcher() {
  const [label, setLabel] = useState(false)
  return (
    <>
      <div className="mb-5 inline-flex max-w-full rounded-xl border border-hairline bg-white p-1 text-sm font-semibold sm:text-base">
        <button
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 aria-pressed:bg-ink aria-pressed:text-white sm:px-5"
          type="button"
          aria-pressed={!label}
          onClick={() => setLabel(false)}
        >
          <SwatchBook size={17} />
          รูปผนัง
        </button>
        <button
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 aria-pressed:bg-ink aria-pressed:text-white sm:px-5"
          type="button"
          aria-pressed={label}
          onClick={() => setLabel(true)}
        >
          <ScanLine size={17} />
          รหัสบนฉลาก
        </button>
      </div>
      {label ? <LabelReader /> : <WallPhoto />}
    </>
  )
}
