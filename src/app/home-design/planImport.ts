import { makeWall, type Wall } from './design'

// Keep existing openings and only fill uncovered lengths of a detected stroke.
export function newWalls(detected: Wall[], existing: Wall[], width: number, depth: number) {
  const added: Wall[] = []
  for (const line of detected) {
    const vertical = line.x === line.x2
    const [cross, along, end, other] = vertical
      ? (['x', 'z', 'z2', 'x2'] as const)
      : (['z', 'x', 'x2', 'z2'] as const)
    const pos = line[cross]
    const tolerance = Math.max(2 / 384, 0.08 / (vertical ? width : depth))
    const min = 0.15 / (vertical ? depth : width)
    let gaps = [[line[along], line[end]] as const]
    for (const wall of [...existing, ...added]) {
      if (Math.abs(wall[cross] - pos) > tolerance || Math.abs(wall[other] - pos) > tolerance)
        continue
      const lo = Math.min(wall[along], wall[end])
      const hi = Math.max(wall[along], wall[end])
      gaps = gaps
        .flatMap(
          ([a, b]) =>
            [
              [a, Math.min(b, lo)],
              [Math.max(a, hi), b],
            ] as const,
        )
        .filter(([a, b]) => b - a >= min)
      if (!gaps.length) break
    }
    for (const [a, b] of gaps) {
      if (b - a >= min) added.push(vertical ? makeWall(pos, a, pos, b) : makeWall(a, pos, b, pos))
    }
  }
  return added
}
