// Target size, WCAG 2.2. 2.5.8 (AA): a target is at least 24 by 24 CSS px, or a 24 px circle centred on it touches no
// other target and no other small target's circle. 2.5.5 (AAA): 44 by 44, shown as information only.
export const AA = 24
export const AAA = 44

export type Box = { left: number; top: number; width: number; height: number }

// Targets that may stay below 24 by 24, as `name: reason`. Empty: nothing here needs one. 2.5.8 allows an inline link
// in a sentence, a size the browser sets (a native control left unstyled) and a size the law or the meaning requires.
export const TARGET_EXCEPTIONS: Record<string, string> = {}

const centre = (box: Box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

// The distance from a point to the nearest point of a box (0 inside it).
const distanceTo = (point: { x: number; y: number }, box: Box) => {
  const dx = Math.max(box.left - point.x, 0, point.x - (box.left + box.width))
  const dy = Math.max(box.top - point.y, 0, point.y - (box.top + box.height))
  return Math.hypot(dx, dy)
}

export const bigEnough = (box: Pick<Box, 'width' | 'height'>, min = AA) => box.width >= min - 0.5 && box.height >= min - 0.5

/** 2.5.8 for one target among the others on the page: 'size', 'spacing' or 'fails'. */
export function minimum(box: Box, others: Box[]): 'size' | 'spacing' | 'fails' {
  if (bigEnough(box)) return 'size'
  const middle = centre(box)
  const radius = AA / 2
  const clear = others.every((other) => {
    if (distanceTo(middle, other) < radius) return false
    if (bigEnough(other)) return true
    const theirs = centre(other)
    return Math.hypot(middle.x - theirs.x, middle.y - theirs.y) >= AA
  })
  return clear ? 'spacing' : 'fails'
}
