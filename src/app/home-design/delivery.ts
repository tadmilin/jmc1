import { z } from 'zod'
import { site } from '@/content/site'
import { projectSchema, type Project } from './design'

const cameraSchema = z.object({
  date: z
    .string()
    .date()
    .min(10)
    .refine((v) => v >= '1900-01-01' && v <= '2100-12-31'),
  hour: z.number().min(0).lt(24),
  floor: z.number().int().min(0).max(3),
  view: z.enum(['plan', 'frame', 'inside', 'outside', 'walk']),
  room: z.number().int().min(0).max(39),
  fullWalls: z.boolean(),
})
export type CameraState = z.infer<typeof cameraSchema>
export function readDesign(text: string) {
  const { camera, ...project } = projectSchema
    .extend({ camera: cameraSchema.optional() })
    .parse(JSON.parse(text))
  if (camera && !project.levels[camera.floor]?.rooms[camera.room])
    throw Error('Invalid floor or room')
  return { project, camera }
}

export function safeName(name: string) {
  return (
    name
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, ' ')
      .trim() || 'JMC'
  )
}
export function customerFile(
  html: string,
  project: Project,
  camera: CameraState,
  includePhotos: boolean,
  includeLocation: boolean,
) {
  const data = { ...project, camera }
  if (!includePhotos) data.photos = {}
  if (!includeLocation) {
    data.lat = site.geo.lat
    data.lng = site.geo.lng
    data.solar = { ...project.solar, climate: null }
  }
  const marker = '<script type="application/json" id="jmc-data"></script>'
  const index = html.indexOf(marker)
  if (index < 0) throw Error('Missing template')
  // Keep names and room labels inside the JSON script, even when a customer enters HTML.
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  const at = index + marker.length - 9
  return new File(
    [html.slice(0, at), json, html.slice(at)],
    safeName(project.name) + ' - JMC.html',
    { type: 'text/html' },
  )
}
export function downloadFile(file: File) {
  const href = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = href
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
}
