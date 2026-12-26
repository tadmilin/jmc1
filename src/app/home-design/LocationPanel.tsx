'use client'

import { useRef, useState } from 'react'
import { LocateFixed } from 'lucide-react'
import { projectSchema, type Project } from './design'
import { sunVector } from './solar'

const bounds = projectSchema.pick({ lat: true, lng: true })
const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY
const maps = 'https://www.google.com/maps'

function parseLocation(value: string) {
  let text = value.trim()
  try {
    text = decodeURIComponent(text).replace(/\+/g, ' ')
  } catch {
    return
  }
  // Place pins take precedence over the viewport center in long Maps URLs.
  const match =
    text.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) ??
    text.match(
      /(?:[?&](?:query|q|center|viewpoint|ll)=|\/(?:place|search)\/)\s*(-?[\d.]+),\s*(-?[\d.]+)/i,
    ) ??
    text.match(/@(-?[\d.]+),\s*(-?[\d.]+)/) ??
    text.match(/^(-?[\d.]+)(?:\s*,\s*|\s+)(-?[\d.]+)$/)
  if (match) return { lat: Number(match[1]), lng: Number(match[2]) }
}

type Props = {
  project: Project
  change: (patch: Partial<Project>) => void
  date: string
  setDate: (date: string) => void
  hour: number
  setHour: (hour: number) => void
}

export default function LocationPanel({ project, change, date, setDate, hour, setHour }: Props) {
  const { lat, lng, bearing } = project
  const [input, setInput] = useState('')
  const [message, setMessage] = useState('')
  const [locating, setLocating] = useState(false)
  const [preview, setPreview] = useState('')
  const locationButton = useRef<HTMLButtonElement>(null)
  const coords = encodeURIComponent(lat + ',' + lng)
  const sun = sunVector(lat, lng, date, hour, bearing)
  const minutes = Math.round(hour * 60)
  const clock = [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')

  function apply(point?: { lat: number; lng: number }) {
    const result = bounds.safeParse(point)
    if (!result.success) {
      setMessage('ตรวจสอบพิกัดในไทยอีกครั้ง ลิงก์ย่อไม่มีพิกัด ให้คัดลอกตัวเลขจากหมุด')
      return
    }
    setMessage('ใช้พิกัดนี้แล้ว โปรดตรวจตำแหน่งหมุดก่อนคำนวณ')
    setInput('')
    setPreview('')
    change(result.data)
  }

  function locate() {
    if (!navigator.geolocation) return setMessage('ต้องใช้ HTTPS และเปิดบริการตำแหน่งบนอุปกรณ์')
    setLocating(true)
    setMessage('กำลังค้นหาตำแหน่ง…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!locationButton.current) return
        setLocating(false)
        apply({ lat: coords.latitude, lng: coords.longitude })
      },
      () => {
        setLocating(false)
        setMessage('อ่านตำแหน่งไม่ได้ โปรดอนุญาตการเข้าถึง หรือกรอกพิกัดเอง')
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  return (
    <>
      <h2>ที่ตั้งและทิศหน้าบ้าน</h2>
      <label className="hd-field">
        พิกัดหรือลิงก์เต็ม Google Maps
        <input
          maxLength={4096}
          value={input}
          placeholder="ละติจูด, ลองจิจูด"
          onChange={(e) => setInput(e.target.value)}
        />
      </label>
      <div className="hd-row">
        <button
          className="hd-action"
          type="button"
          disabled={locating || !input.trim()}
          onClick={() => apply(parseLocation(input))}
        >
          ใช้พิกัด
        </button>
        <button
          ref={locationButton}
          className="hd-secondary"
          type="button"
          disabled={locating}
          onClick={locate}
        >
          <LocateFixed size={16} /> ตำแหน่งฉัน
        </button>
      </div>
      <p className="hd-note" role="status">
        {message || 'เลือกจุดในประเทศไทยเพื่อจำลองแสงตามเวลาท้องถิ่น'}
      </p>
      <div className="hd-row">
        {(['lat', 'lng'] as const).map((field) => (
          <label className="hd-field" key={field}>
            {field === 'lat' ? 'ละติจูด' : 'ลองจิจูด'}
            <input
              type="number"
              step="any"
              inputMode="decimal"
              disabled={locating}
              key={project[field]}
              defaultValue={Number(project[field].toFixed(7))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              onBlur={(e) => {
                const value = e.currentTarget.valueAsNumber
                if (value === Number(project[field].toFixed(7))) return
                apply({ lat, lng, [field]: value })
                e.currentTarget.value = String(Number(project[field].toFixed(7)))
              }}
            />
          </label>
        ))}
      </div>
      <label className="hd-field">
        ทิศหน้าบ้าน · {bearing}° ตามเข็มจากเหนือ
        <input
          type="range"
          min="0"
          max="360"
          value={bearing}
          onChange={(e) => change({ bearing: e.target.valueAsNumber })}
        />
      </label>
      <h3>แดดและเงา</h3>
      <label className="hd-field">
        วันที่
        <input
          type="date"
          value={date}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid) setDate(e.target.value)
          }}
        />
      </label>
      <label className="hd-field">
        เวลาไทย · {clock} น.
        <input
          type="range"
          min={0}
          max={1439}
          step={1}
          value={minutes}
          onChange={(e) => setHour(e.target.valueAsNumber / 60)}
        />
      </label>
      <p className="hd-note">
        {sun.altitude > 0
          ? 'ดวงอาทิตย์อยู่ที่มุมทิศ ' +
            sun.azimuth.toFixed(1) +
            '° สูงจากขอบฟ้า ' +
            sun.altitude.toFixed(1) +
            '°'
          : 'ดวงอาทิตย์อยู่ใต้ขอบฟ้า'}
      </p>
      <h3>สำรวจสถานที่จริง</h3>
      <p className="hd-note">
        เมื่อกดดูแผนที่ ระบบจะส่งพิกัดนี้ให้ Google ภาพอ้างอิงไม่รวมอยู่ในโมเดลหรือเงาจำลอง
      </p>
      <div className="hd-row">
        <a
          className="hd-secondary"
          target="_blank"
          rel="noopener noreferrer"
          href={maps + '/search/?api=1&query=' + coords}
        >
          Google Maps
        </a>
        <a
          className="hd-secondary"
          target="_blank"
          rel="noopener noreferrer"
          href={maps + '/@?api=1&map_action=map&basemap=satellite&zoom=19&center=' + coords}
        >
          ภาพดาวเทียม
        </a>
      </div>
      <a
        className="hd-secondary"
        target="_blank"
        rel="noopener noreferrer"
        href={maps + '/@?api=1&map_action=pano&viewpoint=' + coords}
      >
        Street View ใกล้หมุด
      </a>
      {embedKey && (
        <>
          <button
            className="hd-secondary"
            type="button"
            onClick={() => setPreview(preview === coords ? '' : coords)}
          >
            {preview === coords ? 'ปิดแผนที่' : 'โหลดแผนที่ Google ในหน้านี้'}
          </button>
          {preview === coords && (
            <iframe
              className="w-full rounded-xl"
              height="240"
              title="ภาพดาวเทียมจาก Google Maps"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              src={
                maps +
                '/embed/v1/view?key=' +
                encodeURIComponent(embedKey) +
                '&maptype=satellite&zoom=19&center=' +
                coords
              }
            />
          )}
        </>
      )}
    </>
  )
}
