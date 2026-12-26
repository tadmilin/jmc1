import React from 'react'
import {
  Bath,
  BrickWall,
  Columns3,
  Cylinder,
  DoorOpen,
  Drill,
  HardHat,
  PaintBucket,
  Droplets,
  Grid3x3,
  House,
  Layers,
  Mountain,
  Package,
  PaintRoller,
  PlugZap,
  type LucideProps,
} from 'lucide-react'

import type { CatalogIcon } from '@/content/catalog'

const icons: Record<CatalogIcon, React.ComponentType<LucideProps>> = {
  cement: Package,
  brick: BrickWall,
  mountain: Mountain,
  steel: Columns3,
  pile: Cylinder,
  roof: House,
  wall: Layers,
  door: DoorOpen,
  tile: Grid3x3,
  paint: PaintRoller,
  pipe: Droplets,
  bath: Bath,
  plug: PlugZap,
  tool: Drill,
  equipment: HardHat,
  chemicals: PaintBucket,
}

export function GroupIcon({ icon, ...props }: { icon: CatalogIcon } & LucideProps) {
  const Icon = icons[icon]
  return <Icon aria-hidden="true" {...props} />
}
