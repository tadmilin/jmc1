'use client'

import Image from 'next/image'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { heroPhotos } from '@/content/heroPhotos'

const total = heroPhotos.length
const number = (n: number) => String(n).padStart(2, '0')

export function HeroSlides() {
  const root = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [frame, setFrame] = useState({ previous: 0, current: 0, target: 0 })
  const [playing, setPlaying] = useState(false)
  const [visible, setVisible] = useState(false)
  const [hover, setHover] = useState(false)
  const { current, target, previous } = frame

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => setPlaying(!motion.matches)
    let onScreen = false
    const visibility = () => setVisible(onScreen && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting
      visibility()
    })
    preference()
    observer.observe(root.current!)
    motion.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  function show(index: number) {
    const next = (index + total) % total
    setFrame((f) =>
      next === f.previous
        ? { previous: f.current, current: next, target: next }
        : { ...f, target: next },
    )
  }

  useEffect(() => {
    if (!playing || !visible || hover || current !== target) return
    const timer = window.setTimeout(() => show(current + 1), 5500)
    return () => window.clearTimeout(timer)
  }, [playing, visible, hover, current, target])

  return (
    <div
      ref={root}
      role="region"
      aria-label="ภาพถ่ายจากจงมีชัยค้าวัสดุ"
      aria-roledescription="ภาพสไลด์"
      className="hero-slides absolute inset-0 isolate overflow-hidden bg-ink text-white"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHover(true)
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) setPlaying(false)
      }}
      onTouchStart={(e) => {
        const t = e.touches[0]
        start.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
      }}
      onTouchEnd={(e) => {
        const from = start.current
        const to = e.changedTouches[0]
        start.current = null
        if (!from || !to) return
        const dx = to.clientX - from.x
        if (Math.abs(dx) > Math.max(40, Math.abs(to.clientY - from.y)))
          show(target + (dx < 0 ? 1 : -1))
      }}
    >
      {heroPhotos.map((photo, i) => {
        if (i !== current && i !== previous && i !== target) return null
        return (
          <Image
            key={photo.src}
            src={photo.src}
            alt={i === current ? photo.alt : ''}
            fill
            priority={i === 0}
            loading={i === 0 ? undefined : 'eager'}
            unoptimized
            draggable={false}
            style={{ objectPosition: photo.position }}
            className={
              i === current
                ? 'hero-photo-active z-10 object-cover'
                : i === previous
                  ? 'object-cover'
                  : 'opacity-0 object-cover'
            }
            onLoad={() =>
              setFrame((f) =>
                i === f.target && i !== f.current ? { ...f, previous: f.current, current: i } : f,
              )
            }
            onError={() => setFrame((f) => (i === f.target ? { ...f, target: f.current } : f))}
          />
        )
      })}
      <div className="hero-slide-shade pointer-events-none absolute inset-0 z-20" />
      <div className="absolute inset-x-5 bottom-2 z-30 sm:inset-x-8 sm:bottom-4 lg:left-[15%] xl:bottom-7 xl:right-12">
        <div className="flex items-end justify-between gap-3">
          <div aria-live={playing ? 'off' : 'polite'} aria-atomic>
            <p className="mb-1 font-mono text-xs font-medium tracking-widest text-white/75">
              <span className="text-[#ffda66]">{number(current + 1)}</span> / {number(total)}
            </p>
            <p className="text-lg font-semibold leading-tight sm:text-2xl">
              {heroPhotos[current]!.caption}
            </p>
          </div>
          <div className="hero-slide-controls flex shrink-0">
            <button type="button" aria-label="ภาพก่อนหน้า" onClick={() => show(target - 1)}>
              <ArrowLeft size={20} />
            </button>
            <button
              type="button"
              aria-label={playing ? 'หยุดสไลด์ชั่วคราว' : 'เล่นสไลด์'}
              onClick={() => setPlaying((v) => !v)}
            >
              {playing ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
            </button>
            <button type="button" aria-label="ภาพถัดไป" onClick={() => show(target + 1)}>
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
        <div className="mt-1 flex sm:mt-2">
          {heroPhotos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              className="hero-slide-track h-8 flex-1"
              aria-label={`ภาพที่ ${i + 1} ${photo.caption}`}
              aria-current={i === current ? 'true' : undefined}
              onClick={() => show(i)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
