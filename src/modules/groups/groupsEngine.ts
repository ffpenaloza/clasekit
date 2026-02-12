import type { GroupOptions } from '../../core/types'

function xmur3(str: string) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return h >>> 0
  }
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = a[i]!
    a[i] = a[j]!
    a[j] = tmp
  }
  return a
}

export function parseNames(raw: string): string[] {
  return raw
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean)
}

/**
 * Regla: nadie queda solo.
 * Si hay un grupo de 1, se fusiona esa persona al grupo más pequeño.
 * Puede quedar un grupo más grande (permitido).
 */
function enforceNoSingletons(groups: string[][]): string[][] {
  let gs = groups.map(g => [...g]).filter(g => g.length > 0)

  while (true) {
    const idx = gs.findIndex(g => g.length === 1)
    if (idx === -1) break
    if (gs.length === 1) break

    const target = gs[idx]
    if (!target) break
    const student = target[0]
    if (!student) break
    gs.splice(idx, 1)

    gs.sort((a, b) => a.length - b.length)
    if (gs[0]) gs[0].push(student)
  }

  return gs
}

export function makeGroups(names: string[], options: GroupOptions) {
  const seed = options.seed?.trim() || crypto.randomUUID().slice(0, 8)
  const seedFn = xmur3(seed)
  const rand = mulberry32(seedFn())

  const clean = names.map(n => n.trim()).filter(Boolean)
  const ordered = options.shuffle ? shuffle(clean, rand) : clean

  let groups: string[][] = []

  if (options.mode === 'groupSize') {
    const size = Math.max(2, Math.floor(options.value))
    for (let i = 0; i < ordered.length; i += size) {
      groups.push(ordered.slice(i, i + size))
    }
  } else {
    const count = Math.max(2, Math.floor(options.value))
    groups = Array.from({ length: Math.min(count, ordered.length) }, () => [])
    if (groups.length > 0) {
      ordered.forEach((name, idx) => {
        groups[idx % groups.length]!.push(name)
      })
    }
  }

  groups = enforceNoSingletons(groups)

  return { seed, groups }
}

export function formatGroupsForWhatsApp(groups: string[][]) {
  return groups
    .map((g, i) => `Grupo ${i + 1}\n- ${g.join('\n- ')}`)
    .join('\n\n')
}
