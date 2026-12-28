'use client'

/* global google */

import Script from 'next/script'
import { LocateFixed, MapPin, Navigation } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { site } from '@/content/site'

const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
type Point = google.maps.LatLngLiteral

function pin(map: google.maps.Map, position: Point, content: string) {
  const label = new google.maps.InfoWindow({
    position,
    content,
    headerDisabled: true,
    disableAutoPan: true,
  })
  label.open({ map, shouldFocus: false })
  return label
}

export function DeliveryRoute() {
  const canvas = useRef<HTMLDivElement>(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const [map, setMap] = useState<google.maps.Map>()
  const [origin, setOrigin] = useState<Point>()
  const [address, setAddress] = useState('')
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState('')
  const [route, setRoute] = useState<google.maps.routes.Route>()
  const interactive = Boolean(key) && !failed
  const start = origin ? `${origin.lat},${origin.lng}` : address.trim()
  const directions = new URL(site.maps.directionsUrl)
  directions.searchParams.set('travelmode', 'driving')
  if (start) directions.searchParams.set('origin', start)

  useEffect(() => {
    if (!started || !interactive) return
    const fail = () => {
      setFailed(true)
      setMessage('เปิดแผนที่ไม่ได้ ใช้ปุ่มด้านล่างเพื่อดูเส้นทางใน Google Maps')
    }
    const browser = window as Window & { gm_authFailure?: () => void }
    browser.gm_authFailure = fail
    const timer = map ? undefined : window.setTimeout(fail, 15000)
    return () => {
      window.clearTimeout(timer)
      delete browser.gm_authFailure
    }
  }, [started, interactive, map])

  useEffect(() => {
    if (!map || !interactive) return
    const shop = pin(map, site.geo, site.name)
    const listener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (!locating && event.latLng) setOrigin(event.latLng.toJSON())
    })
    return () => {
      shop.close()
      listener.remove()
    }
  }, [map, interactive, locating])

  useEffect(() => {
    if (!map || !origin || !interactive) return
    const customer = pin(map, origin, 'จุดเริ่มต้น')
    let active = true
    let lines: google.maps.Polyline[] = []
    setRoute(undefined)
    setMessage('กำลังคำนวณเส้นทาง…')
    map.panTo(origin)

    const calculate = async () => {
      try {
        const { Route } = (await google.maps.importLibrary('routes')) as google.maps.RoutesLibrary
        if (!active) return
        const { routes } = await Route.computeRoutes({
          origin,
          destination: site.geo,
          travelMode: 'DRIVING',
          routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
          fields: ['path', 'viewport', 'distanceMeters', 'durationMillis', 'warnings'],
        })
        if (!active) return
        const result = routes?.[0]
        if (result?.distanceMeters == null || result.durationMillis == null) throw Error('No route')
        lines = result.createPolylines()
        lines.forEach((line) => line.setMap(map))
        if (result.viewport) map.fitBounds(result.viewport, 56)
        setRoute(result)
        setMessage('')
      } catch {
        if (active) setMessage('คำนวณไม่ได้ ลองปักหมุดใกล้ถนน หรือดูเส้นทางใน Google Maps')
      }
    }

    // Avoid billing a route for every tap in a rapid sequence.
    const timer = window.setTimeout(calculate, 350)
    return () => {
      active = false
      window.clearTimeout(timer)
      customer.close()
      lines.forEach((line) => line.setMap(null))
    }
  }, [map, origin, interactive])

  function locate() {
    setOrigin(undefined)
    setRoute(undefined)
    const denied = () => {
      setLocating(false)
      setMessage(
        interactive
          ? 'อ่านตำแหน่งไม่ได้ ลองปักหมุดบนแผนที่'
          : 'อ่านตำแหน่งไม่ได้ กรอกจุดเริ่มต้นด้านล่างได้เลย',
      )
    }
    if (interactive) setStarted(true)
    if (!navigator.geolocation) return denied()
    setLocating(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        setOrigin({ lat: coords.latitude, lng: coords.longitude })
      },
      denied,
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  return (
    <div className="rounded-3xl border border-shop-blue/20 bg-shop-ice p-4 sm:p-6">
      <h3 className="text-2xl font-bold tracking-tight">จากจุดของคุณมาร้าน</h3>
      <p className="mb-4 mt-1 text-sm leading-relaxed text-stone-600">
        {interactive
          ? 'ปักหมุดต้นทางหรือใช้ตำแหน่งปัจจุบัน เพื่อดูระยะทางและเวลาขับรถโดยประมาณ'
          : 'เลือกตำแหน่งหรือกรอกต้นทาง แล้วเปิด Google Maps เพื่อดูระยะทางและเวลาขับรถโดยประมาณ'}
      </p>
      <div className="overflow-hidden rounded-2xl bg-white">
        {key && interactive && started ? (
          <>
            <Script
              src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&language=th&region=TH&v=weekly`}
              onError={() => setFailed(true)}
              onReady={() => {
                if (!canvas.current || map) return
                try {
                  setMap(
                    new google.maps.Map(canvas.current, {
                      center: site.geo,
                      zoom: 13,
                      streetViewControl: false,
                      mapTypeControl: false,
                      clickableIcons: false,
                    }),
                  )
                } catch {
                  setFailed(true)
                }
              }}
            />
            <div ref={canvas} className="h-72 sm:h-80" aria-label="แผนที่ปักจุดเริ่มต้น" />
          </>
        ) : (
          <iframe
            title={`จุดหมายปลายทาง ${site.name}`}
            src={site.maps.embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-56 w-full sm:h-72"
            allowFullScreen
          />
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="btn bg-shop text-white hover:bg-shop-blue"
        >
          <LocateFixed size={18} />
          {locating ? 'กำลังค้นหาตำแหน่ง…' : 'ใช้ตำแหน่งฉัน'}
        </button>
        {interactive && !started && (
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="btn bg-white ring-1 ring-black/20"
          >
            <MapPin size={18} />
            ปักหมุดเอง
          </button>
        )}
      </div>
      <div role="status" className="mt-3 text-sm">
        {interactive && started && !map ? 'กำลังเปิดแผนที่…' : message}
        {map &&
          interactive &&
          !origin &&
          !locating &&
          !message &&
          'แตะแผนที่ตรงจุดที่ต้องการเริ่มเดินทาง'}
        {interactive && route?.distanceMeters != null && route.durationMillis != null && (
          <>
            <p className="text-xl font-bold">
              {route.distanceMeters < 1000
                ? `${route.distanceMeters} ม.`
                : `${(route.distanceMeters / 1000).toFixed(1)} กม.`}
              {' · ประมาณ '}
              {Math.ceil(route.durationMillis / 60000)} นาที
            </p>
            <p>เส้นทางรถยนต์ถึงร้าน เวลาอาจเปลี่ยนตามการจราจร</p>
            {route.warnings?.map((warning) => <p key={warning}>{warning}</p>)}
          </>
        )}
      </div>
      {!interactive && (
        <label className="mt-3 block text-sm font-medium">
          จุดเริ่มต้น
          <input
            className="field mt-1 w-full text-base"
            placeholder="ชื่อสถานที่ ที่อยู่ หรือพิกัด"
            value={origin ? start : address}
            maxLength={300}
            disabled={locating}
            onChange={(event) => {
              setOrigin(undefined)
              setAddress(event.target.value)
              setMessage('')
            }}
          />
        </label>
      )}
      <a
        href={directions.href}
        target="_blank"
        rel="noopener noreferrer"
        className="btn mt-4 w-full gap-1 bg-shop-blue px-2 text-sm text-white hover:bg-shop sm:text-base"
      >
        <Navigation size={17} />
        ดูเส้นทางใน Google Maps
      </a>
      <p className="mt-2 text-xs leading-relaxed text-stone-600">
        เมื่อดูเส้นทาง ระบบจะส่งจุดเริ่มต้นให้ Google Maps เพื่อคำนวณการเดินทาง
      </p>
    </div>
  )
}
