'use client'

import { useEffect, useRef, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

type DepthMap = { width: number; height: number; depth: Float32Array }
const loading = 'กำลังเตรียมโมเดล Depth Anything V2 Small'

function showPhoto(canvas: HTMLCanvasElement, image: HTMLImageElement, map: DepthMap) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.setClearColor('#101a31')
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20)
  const distance = 3
  camera.position.z = distance
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 1.6
  controls.maxDistance = 4
  controls.minAzimuthAngle = -0.28
  controls.maxAzimuthAngle = 0.28
  controls.minPolarAngle = Math.PI / 2 - 0.19
  controls.maxPolarAngle = Math.PI / 2 + 0.19
  controls.rotateSpeed = 0.22
  const geometry = new THREE.PlaneGeometry(2, 2, map.width - 1, map.height - 1)
  const texture = new THREE.Texture(image)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)
  const render = () => renderer.render(scene, camera)
  const ratio = image.naturalWidth / image.naturalHeight
  const fit = Math.max(1, ratio)
  const { position, uv } = geometry.attributes
  function setDepth(gain: number) {
    // Move vertices along their viewing rays to reproduce the original front view exactly.
    map.depth.forEach((depth, i) => {
      const z = gain * depth
      const scale = (1 - z / distance) / fit
      position!.setXYZ(i, (2 * uv!.getX(i) - 1) * ratio * scale, (2 * uv!.getY(i) - 1) * scale, z)
    })
    position!.needsUpdate = true
    render()
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const halfHeight = Math.max(1, ratio / camera.aspect) / fit
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((halfHeight * 1.1) / distance))
    camera.updateProjectionMatrix()
    render()
  })
  resize.observe(canvas)
  controls.addEventListener('change', render)
  controls.rotateLeft(0.15)
  controls.update()
  return {
    setDepth,
    reset: () => controls.reset(),
    dispose() {
      resize.disconnect()
      controls.dispose()
      texture.dispose()
      material.dispose()
      geometry.dispose()
      renderer.dispose()
    },
  }
}

export default function PhotoDepth({ photo, onClose }: { photo: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<ReturnType<typeof showPhoto> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState(loading)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  useEffect(() => {
    setStatus(loading)
    setFailed(false)
    let worker: Worker
    let workerUrl: string | undefined
    let active = true
    const fail = () => {
      worker?.terminate()
      if (!active) return
      setFailed(true)
      setStatus('เปิดภาพ 3D ไม่สำเร็จ โปรดตรวจสอบอินเทอร์เน็ตและการรองรับ WebGL 2')
    }
    try {
      const code = document.getElementById('jmc-worker')?.textContent
      if (code) {
        workerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        worker = new Worker(workerUrl)
      } else worker = new Worker(new URL('./depth.worker.ts', import.meta.url))
    } catch {
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      return fail()
    }
    worker.onerror = fail
    worker.onmessage = async ({ data }: MessageEvent<string | DepthMap | null>) => {
      if (typeof data === 'string') return setStatus(data)
      if (!data) return fail()
      worker.terminate()
      try {
        const image = new Image()
        image.src = photo
        await image.decode()
        if (!active) return
        view.current = showPhoto(canvas.current!, image, data)
        view.current.setDepth(0.8)
        setStatus('')
      } catch {
        fail()
      }
    }
    worker.postMessage(photo)
    return () => {
      active = false
      worker.terminate()
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      view.current?.dispose()
      view.current = null
    }
  }, [photo, attempt])

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="depth-title"
      className="m-auto w-[94vw] max-w-5xl overflow-y-auto rounded-2xl bg-white text-ink backdrop:bg-ink/70"
    >
      <div className="flex items-center justify-between gap-3 py-2 pl-5 pr-3">
        <h2 className="text-lg font-semibold" id="depth-title">
          ภาพถ่ายแบบมีความลึก
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดภาพ 3D"
          className="rounded-xl p-3 hover:bg-concrete"
        >
          <X size={20} />
        </button>
      </div>
      <div className="relative h-[55dvh] max-h-[620px] bg-ink">
        <canvas
          ref={canvas}
          aria-label="ภาพจำลอง 3D จากภาพถ่าย"
          className="block h-full w-full cursor-grab active:cursor-grabbing"
        />
        {status && (
          <div
            className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-cover bg-center p-5 text-center text-white"
            style={{ backgroundImage: `linear-gradient(#0f1938cc,#0f1938cc),url("${photo}")` }}
          >
            {!failed && (
              <span className="h-8 w-8 rounded-full border-2 border-white/30 border-t-white motion-safe:animate-spin" />
            )}
            <p role="status">{status}</p>
            <button
              type="button"
              className="rounded-lg bg-white px-5 py-2 text-ink"
              onClick={failed ? () => setAttempt((value) => value + 1) : onClose}
            >
              {failed ? 'ลองอีกครั้ง' : 'ยกเลิก'}
            </button>
          </div>
        )}
      </div>
      <div className="space-y-2 px-5 py-4 text-sm">
        {!status && (
          <div className="flex items-center gap-4">
            <label className="flex flex-1 items-center gap-3">
              มิติภาพ
              <input
                type="range"
                className="w-0 flex-1 accent-signal"
                min={0}
                max={1.4}
                step={0.05}
                defaultValue={0.8}
                onChange={(e) => view.current?.setDepth(e.currentTarget.valueAsNumber)}
              />
            </label>
            <button
              type="button"
              onClick={() => view.current?.reset()}
              className="flex items-center gap-2 rounded-xl bg-concrete px-3 py-2"
            >
              <RotateCcw size={15} /> มุมเดิม
            </button>
          </div>
        )}
        <p className="text-stone-600">
          ลากเพื่อเอียงภาพ จีบสองนิ้วเพื่อซูม ความลึกประมาณจากภาพเดียว
          จึงวัดระยะจริงหรือดูด้านที่ถูกบังไม่ได้
        </p>
      </div>
    </dialog>
  )
}
