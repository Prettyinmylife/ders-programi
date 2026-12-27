import { overlaps, type Meeting } from './time'

export interface SolverCourse {
  name: string
  sections: Meeting[][]
}

export interface Preferences {
  freeDays: number[]
  earliest: number | null
  priority: 'days' | 'gaps'
}

export interface Timetable {
  /** Chosen section index of each course, in the order the courses were given. */
  choice: number[]
  days: number
  gaps: number
  firstStart: number
  lastEnd: number
  busyFreeDays: number[]
  earlyDays: number[]
}

export interface Solution {
  best: Timetable[]
  total: number
  /** False when the search stopped at the limit, so better timetables may exist. */
  complete: boolean
}

const KEEP = 60
const LIMIT = 200_000

/** Finds the timetables without conflicts and keeps the best ones for the given preferences. */
export function solve(courses: SolverCourse[], preferences: Preferences, limit = LIMIT): Solution {
  const best: { timetable: Timetable; cost: number[] }[] = []
  let total = 0
  const complete = search(courses, (choice) => {
    total++
    const timetable = describe(courses, choice, preferences)
    const cost = costOf(timetable, preferences)
    if (best.length < KEEP || compare(cost, best.at(-1)!.cost) < 0) {
      const position = best.findIndex((other) => compare(cost, other.cost) < 0)
      best.splice(position < 0 ? best.length : position, 0, { timetable, cost })
      if (best.length > KEEP) best.pop()
    }
    return total < limit
  })
  return { best: best.map(({ timetable }) => timetable), total, complete }
}

export function isFeasible(courses: SolverCourse[]): boolean {
  let found = false
  search(courses, () => {
    found = true
    return false
  })
  return found
}

/**
 * When nothing fits, returns the indexes of a smallest-by-inclusion group of courses that cannot be taken
 * together: remove any one of them and the rest of the group fits.
 */
export function findConflict(courses: SolverCourse[]): number[] {
  let group = courses.map((_, index) => index)
  if (isFeasible(courses)) return []
  for (const index of [...group]) {
    const without = group.filter((other) => other !== index)
    if (!isFeasible(without.map((i) => courses[i]!))) group = without
  }
  return group
}

/**
 * Depth-first search over the sections, courses with the fewest sections first. Choosing a section blocks
 * every section that overlaps it; a branch is left as soon as some course has nothing open.
 * Returns false when `visit` asked to stop.
 */
function search(courses: SolverCourse[], visit: (choice: number[]) => boolean): boolean {
  const order = courses.map((_, index) => index)
  order.sort((a, b) => courses[a]!.sections.length - courses[b]!.sections.length)
  const conflicts = order.map((course, depth) =>
    courses[course]!.sections.map((section) =>
      order
        .slice(depth + 1)
        .flatMap((later, offset) =>
          courses[later]!.sections.flatMap((other, index) =>
            section.some((a) => other.some((b) => overlaps(a, b)))
              ? [[depth + 1 + offset, index] as const]
              : [],
          ),
        ),
    ),
  )
  const blocked = order.map((course) => courses[course]!.sections.map(() => 0))
  const choice = courses.map(() => -1)

  const descend = (depth: number): boolean => {
    if (depth === order.length) return visit([...choice])
    for (let section = 0; section < blocked[depth]!.length; section++) {
      if (blocked[depth]![section]! > 0) continue
      choice[order[depth]!] = section
      const overlapping = conflicts[depth]![section]!
      for (const [later, index] of overlapping) blocked[later]![index]!++
      const open = blocked.every((sections, later) => later <= depth || sections.includes(0))
      const goOn = !open || descend(depth + 1)
      for (const [later, index] of overlapping) blocked[later]![index]!--
      if (!goOn) return false
    }
    return true
  }
  return descend(0)
}

function describe(courses: SolverCourse[], choice: number[], preferences: Preferences): Timetable {
  const start = Array<number>(7).fill(Infinity)
  const end = Array<number>(7).fill(0)
  const busy = Array<number>(7).fill(0)
  courses.forEach((course, index) => {
    for (const meeting of course.sections[choice[index]!]!) {
      start[meeting.day] = Math.min(start[meeting.day]!, meeting.start)
      end[meeting.day] = Math.max(end[meeting.day]!, meeting.end)
      busy[meeting.day]! += meeting.end - meeting.start
    }
  })
  const used = [0, 1, 2, 3, 4, 5, 6].filter((day) => busy[day]! > 0)
  return {
    choice,
    days: used.length,
    gaps: used.reduce((sum, day) => sum + end[day]! - start[day]! - busy[day]!, 0),
    firstStart: Math.min(...start),
    lastEnd: Math.max(...end),
    busyFreeDays: used.filter((day) => preferences.freeDays.includes(day)),
    earlyDays: used.filter((day) => start[day]! < (preferences.earliest ?? 0)),
  }
}

/** Compared left to right, so an earlier wish is never traded for a later one. */
function costOf(timetable: Timetable, preferences: Preferences): number[] {
  const { busyFreeDays, earlyDays, days, gaps, lastEnd } = timetable
  const wishes = preferences.priority === 'days' ? [days, gaps] : [gaps, days]
  return [busyFreeDays.length, earlyDays.length, ...wishes, lastEnd]
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i]! - b[i]!
  }
  return 0
}
