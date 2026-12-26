'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Sun } from 'lucide-react'
import type { ZodNumber } from 'zod'
import {
  estimateSolar,
  getClimate,
  neighborSchema,
  roofGeometry,
  siteClimate,
  solarSchema,
  sunVector,
  type SolarSettings,
} from './solar'

type Props = {
  solar: SolarSettings
  change: (patch: Partial<SolarSettings>) => void
  width: number
  depth: number
  roofBase: number
  lat: number
  lng: number
  bearing: number
  date: string
  hour: number
}

function fmt(value: number, decimals = 0) {
  return value.toLocaleString('th-TH', { maximumFractionDigits: decimals })
}

export default function Solar({
  solar,
  change,
  width,
  depth,
  roofBase,
  lat,
  lng,
  bearing,
  date,
  hour,
}: Props) {
  const { altitude, azimuth } = sunVector(lat, lng, date, hour, bearing)
  const climate = siteClimate(solar, lat, lng)
  const pv = useMemo(
    () => estimateSolar(solar, width, depth, roofBase, lat, lng, bearing),
    [solar, width, depth, roofBase, lat, lng, bearing],
  )
  const { capacity, panels } = pv
  const { gable, tilt } = roofGeometry(depth, solar)
  const { neighbor } = solar
  const overlap =
    Math.abs(neighbor.x) < (width + neighbor.w) / 2 &&
    Math.abs(neighbor.z) < (depth + neighbor.d) / 2
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const latest = useRef(change)
  useEffect(() => {
    latest.current = change
  }, [change])
  const request = useRef<AbortController | null>(null)
  useEffect(() => {
    setLoading(false)
    setFailed(false)
    return () => {
      request.current?.abort()
      request.current = null
    }
  }, [lat, lng])

  async function loadClimate() {
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 12000)
    setLoading(true)
    setFailed(false)
    try {
      const result = await getClimate(lat, lng, controller.signal)
      if (!controller.signal.aborted) latest.current({ climate: result })
    } catch {
      if (request.current === controller) setFailed(true)
    } finally {
      clearTimeout(timer)
      if (request.current === controller) setLoading(false)
    }
  }

  function field(
    name: Exclude<keyof SolarSettings, 'climate' | 'neighbor' | 'roofType' | 'panelFace'>,
    label: string,
  ) {
    return numeric(label, solar[name], solarSchema.shape[name], (v) => change({ [name]: v }))
  }

  function dimension(name: Exclude<keyof SolarSettings['neighbor'], 'enabled'>, label: string) {
    return numeric(label, neighbor[name], neighborSchema.shape[name], (v) =>
      change({ neighbor: { ...neighbor, [name]: v } }),
    )
  }

  function numeric(
    label: string,
    value: number,
    schema: ZodNumber,
    update: (value: number) => void,
  ) {
    return (
      <label className="hd-field">
        {label}
        <input
          type="number"
          min={schema.minValue!}
          max={schema.maxValue!}
          step={schema.isInt ? 1 : 'any'}
          key={value}
          defaultValue={value}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          onBlur={(e) => {
            const input = e.currentTarget
            const n = input.valueAsNumber
            const next = Number.isFinite(n)
              ? Math.max(
                  schema.minValue!,
                  Math.min(schema.maxValue!, schema.isInt ? Math.round(n) : n),
                )
              : value
            input.value = String(next)
            if (next !== value) update(next)
          }}
        />
      </label>
    )
  }

  function slider(name: 'tilt' | 'offsetX' | 'offsetZ', label: string) {
    const value = name === 'tilt' ? tilt : solar[name]
    return (
      <label className="hd-field">
        <span className="flex justify-between">
          {label}
          <b>
            {value}
            {name === 'tilt' ? '°' : '%'}
          </b>
        </span>
        <input
          type="range"
          min={name === 'tilt' && gable ? 5 : 0}
          max={solarSchema.shape[name].maxValue!}
          value={value}
          onChange={(e) => change({ [name]: e.currentTarget.valueAsNumber })}
        />
      </label>
    )
  }

  return (
    <>
      <h2>โซลาร์บนหลังคา</h2>
      <div className="rounded-2xl bg-ink p-4 text-white tabular-nums" aria-live="polite">
        <div className="flex items-center justify-between text-sm">
          <span>
            {panels.length} แผง · {fmt(pv.kw, 3)} kWp
          </span>
          <span>{climate ? 'NASA POWER' : 'ค่าแดดสมมติ'}</span>
        </div>
        <div className="my-2">
          <b className="text-3xl">{fmt(pv.kwh)}</b> หน่วย/ปี
        </div>
        <div className="flex justify-between gap-2 border-t border-white/20 pt-2 text-sm">
          <span>
            สุทธิ/ปี
            <br />
            <b>{fmt(pv.net)} บาท</b>
          </span>
          <span>
            คืนทุนอย่างง่าย
            <br />
            <b>{pv.payback === null ? '—' : fmt(pv.payback, 1) + ' ปี'}</b>
          </span>
        </div>
      </div>
      <p className="hd-note flex items-center gap-2">
        <Sun size={16} aria-hidden />
        {altitude > 0
          ? 'ดวงอาทิตย์สูง ' + fmt(altitude) + '° · มุมทิศ ' + fmt(azimuth) + '°'
          : 'ดวงอาทิตย์อยู่ใต้ขอบฟ้า'}
      </p>
      <div className={gable ? 'hd-row' : ''}>
        <label className="hd-field">
          รูปทรงหลังคา
          <select
            value={solar.roofType}
            onChange={(e) => change({ roofType: solarSchema.shape.roofType.parse(e.target.value) })}
          >
            <option value="mono">เพิงหมาแหงน</option>
            <option value="gable">จั่วสมมาตร</option>
            <option value="flat">หลังคาแบน</option>
          </select>
        </label>
        {gable && (
          <label className="hd-field">
            ติดตั้งแผง
            <select
              value={solar.panelFace}
              onChange={(e) =>
                change({ panelFace: solarSchema.shape.panelFace.parse(e.target.value) })
              }
            >
              <option value="both">ทั้งสองด้าน</option>
              <option value="front">ด้านหน้า</option>
              <option value="back">ด้านหลัง</option>
            </select>
          </label>
        )}
      </div>
      {solar.roofType === 'flat' ? (
        <p className="hd-note">แผงวางราบ 0° ไม่รวมขาตั้งเอียงและผนังกันตก</p>
      ) : (
        slider('tilt', 'ความลาดหลังคา')
      )}
      <div className="hd-row">
        {field('count', 'จำนวนแผงรวม')}
        <label className="hd-field">
          แนวแผง
          <select
            value={solar.landscape}
            onChange={(e) => change({ landscape: Number(e.target.value) })}
          >
            <option value={0}>แนวตั้ง</option>
            <option value={1}>แนวนอน</option>
          </select>
        </label>
      </div>
      <p className="hd-note" role="status">
        {capacity === 0
          ? 'หลังคาเล็กเกินไป ลองหมุนแผงหรือขยายพื้นที่'
          : solar.count > capacity
            ? 'พื้นที่ไม่พอ คำนวณเฉพาะที่วางได้ ' + capacity + ' แผง'
            : 'วางได้สูงสุด ' +
              capacity +
              ' แผง' +
              (solar.roofType === 'mono' ? ' · หันหน้า ' + fmt(bearing) + '° จากเหนือ' : '')}
      </p>
      {gable && (
        <div>
          {solar.panelFace === 'both' && (
            <p className="hd-note">แบ่งแผงเท่ากัน ถ้าเป็นเลขคี่เพิ่มหนึ่งแผงด้านหน้า</p>
          )}
          <dl className="hd-values">
            {pv.faces.map((f) => (
              <div key={f.face}>
                <dt>
                  {f.face === 1 ? 'หน้า' : 'หลัง'} {fmt((bearing + (f.face === 1 ? 0 : 180)) % 360)}
                  ° · {f.count} แผง
                </dt>
                <dd>{fmt(f.kwh)} หน่วย/ปี</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <details>
        <summary>เลื่อนตำแหน่งแผง</summary>
        {slider('offsetX', 'ซ้าย → ขวา')}
        {slider('offsetZ', gable ? 'สันจั่ว → ชายคา' : 'หลัง → หน้า')}
        <p className="hd-note">
          แผงจำลอง 1.134 × 2.278 ม. เว้นขอบ{gable ? 'และสันจั่ว' : ''} 30 ซม. ช่องว่าง 4 ซม. จำกัด
          100 แผง
        </p>
      </details>
      <details>
        <summary>เงาจากอาคารข้างเคียง{neighbor.enabled ? ' · เปิด' : ''}</summary>
        <button
          type="button"
          className="hd-secondary"
          aria-pressed={neighbor.enabled}
          onClick={() =>
            change({
              neighbor: {
                ...neighbor,
                enabled: !neighbor.enabled,
                z: !neighbor.enabled && overlap ? (depth + neighbor.d) / 2 + 2 : neighbor.z,
              },
            })
          }
        >
          {neighbor.enabled ? 'ปิดเงาอาคาร' : 'เพิ่มอาคารจำลอง'}
        </button>
        {neighbor.enabled && (
          <>
            <p className="hd-note">
              วัดจากกลางบ้านถึงกลางอาคาร หน่วยเมตร ค่า X บวกไปทางขวา ค่า Z บวกไปหน้าบ้าน
            </p>
            <div className="hd-row">
              {dimension('x', 'ระยะ X')}
              {dimension('z', 'ระยะ Z')}
              {dimension('w', 'กว้าง')}
              {dimension('d', 'ลึก')}
              {dimension('h', 'สูงจากพื้น')}
            </div>
            {overlap && <p role="alert">อาคารซ้อนกับบ้าน โปรดเลื่อนอาคารก่อนใช้ผลคำนวณ</p>}
            <p role="status">เงาบังทำให้ผลิตไฟลดลงประมาณ {fmt(pv.blockedKwh)} หน่วย/ปี</p>
            <p className="hd-note">ตรวจแนวแดดตรงจากกลางแต่ละแผงทุกชั่วโมงของวันกลางเดือน</p>
          </>
        )}
      </details>
      <h3>แสงแดดที่บ้าน</h3>
      {climate ? (
        <>
          <p>
            ใช้ข้อมูลรังสีอาทิตย์รายเดือนจาก NASA POWER ที่ {climate.lat}°, {climate.lng}°
          </p>
          <button type="button" className="hd-secondary" onClick={() => change({ climate: null })}>
            ใช้ค่าที่กรอกเอง
          </button>
        </>
      ) : (
        <>
          {field('sunHours', 'ชั่วโมงแดดเต็มกำลัง/วัน บนพื้นราบ')}
          <p className="hd-note">
            เมื่อกดโหลด จะส่งเฉพาะพิกัดปัดเศษ 2 ตำแหน่งไปยัง NASA POWER
            เพื่อใช้ค่าเฉลี่ยภูมิอากาศของพื้นที่
          </p>
          <button type="button" className="hd-secondary" disabled={loading} onClick={loadClimate}>
            {loading ? 'กำลังโหลด…' : 'โหลดค่าแดดจาก NASA POWER'}
          </button>
          {failed && <p role="alert">โหลดไม่สำเร็จ ยังใช้ค่าที่กรอกเอง ลองอีกครั้งได้</p>}
        </>
      )}
      <div className="hd-row">
        {field('loss', 'สูญเสียระบบ %')}
        {field('shade', 'เงาบังเพิ่ม %')}
      </div>
      <p className="hd-note">
        ระบบคำนวณเฉพาะเงาอาคารที่เพิ่มไว้ด้านบน กรอกเงาจากต้นไม้และวัตถุอื่นตลอดปีเพิ่มเอง
      </p>
      <details>
        <summary>ค่าไฟและต้นทุนสมมติ</summary>
        <div className="hd-row">
          {field('watts', 'วัตต์/แผง')}
          {field('price', 'บาท/แผง')}
          {field('install', 'อุปกรณ์และติดตั้ง ฿')}
          {field('maintenance', 'ดูแล ฿/ปี')}
          {field('usage', 'ใช้ไฟ หน่วย/เดือน')}
          {field('selfUse', 'ใช้เอง % ที่ผลิต')}
          {field('buy', 'ซื้อไฟ ฿/หน่วย')}
          {field('sell', 'ขายไฟ ฿/หน่วย')}
        </div>
        <p className="hd-note">
          ใส่ราคาตามบิลและใบเสนอราคา หากไม่มีสัญญารับซื้อไฟ ให้ใช้ราคาขาย 0 บาท
        </p>
      </details>
      <h3>ผลประเมินต่อปี</h3>
      <dl className="grid grid-cols-[1fr_auto] gap-1 text-sm tabular-nums [&_dd]:text-right">
        <dt>ลงทุนครั้งแรก</dt>
        <dd>{fmt(pv.cost)} บาท</dd>
        <dt>ใช้เอง</dt>
        <dd>{fmt(pv.used)} หน่วย</dd>
        <dt>ประหยัดค่าไฟ</dt>
        <dd>{fmt(pv.saved)} บาท</dd>
        <dt>รายได้ขายส่วนเกิน</dt>
        <dd>{fmt(pv.revenue)} บาท</dd>
        <dt>หักค่าดูแล</dt>
        <dd>{fmt(panels.length ? solar.maintenance : 0)} บาท</dd>
      </dl>
      {pv.payback === null && panels.length > 0 && (
        <p>ผลตอบแทนสุทธิไม่เป็นบวก จึงไม่คืนทุนตามสมมติฐานนี้</p>
      )}
      <details>
        <summary>ไฟฟ้ารายเดือนและวิธีประเมิน</summary>
        {pv.months.map((v, i) => (
          <div key={i} className="flex items-center gap-2 text-sm tabular-nums">
            <span className="w-8">
              {'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ')[i]}
            </span>
            <progress
              className="min-w-0 flex-1 accent-signal"
              aria-label={'หน่วยไฟเดือน ' + (i + 1)}
              max={Math.max(...pv.months, 1)}
              value={v}
            />
            <span className="w-20 text-right">{fmt(v)} หน่วย</span>
          </div>
        ))}
        <p className="hd-note">
          ประเมินจากมุมแดดรายชั่วโมงกลางเดือน ทิศและความลาดหลังคา
          สมมติแสงกระจายสม่ำเสมอและพื้นสะท้อน 20% เมื่อกรอกแดดเองใช้แสงกระจาย 50%
          วันที่และเวลาเปลี่ยนเงาในภาพเท่านั้น
        </p>
        <p className="hd-note">
          จำกัดการใช้เองไม่เกินยอดใช้ไฟรายเดือน
          คืนทุนจากเงินลงทุนหารด้วยค่าไฟที่ลดได้บวกรายได้ขายไฟลบค่าดูแล ไม่รวมการเสื่อม ดอกเบี้ย
          ภาษีและการเปลี่ยนอุปกรณ์
        </p>
        <p className="hd-note">
          อ้างอิง{' '}
          <a
            className="underline"
            href="https://power.larc.nasa.gov/docs/services/api/temporal/climatology/"
            target="_blank"
            rel="noopener noreferrer"
          >
            NASA POWER
          </a>{' '}
          และ{' '}
          <a
            className="underline"
            href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF"
            target="_blank"
            rel="noopener noreferrer"
          >
            NOAA
          </a>
        </p>
      </details>
      <p className="hd-note">
        ตัวเลขสมมติสำหรับเปรียบเทียบแบบเท่านั้น ให้ผู้เชี่ยวชาญตรวจหลังคา เงาบัง
        ระบบไฟและราคาจริงก่อนลงทุน
      </p>
    </>
  )
}
