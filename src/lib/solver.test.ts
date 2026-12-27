import { describe, expect, it } from 'vitest'
import { findConflict, isFeasible, solve, type Preferences, type SolverCourse } from './solver'
import { overlaps, parseMeetings } from './time'

const NONE: Preferences = { freeDays: [], earliest: null, priority: 'days' }

function course(name: string, ...sections: string[]): SolverCourse {
  return { name, sections: sections.map((text) => parseMeetings(text).meetings!) }
}

/** Every combination, checked pair by pair: slow, but too simple to be wrong. */
function bruteForce(courses: SolverCourse[]): string[] {
  let choices: number[][] = [[]]
  for (const { sections } of courses) {
    choices = choices.flatMap((choice) => sections.map((_, index) => [...choice, index]))
  }
  return choices
    .filter((choice) => {
      const chosen = choice.map((section, index) => courses[index]!.sections[section]!)
      return !chosen.some((a, i) =>
        chosen.slice(i + 1).some((b) => a.some((x) => b.some((y) => overlaps(x, y)))),
      )
    })
    .map(String)
}

/** Small seeded generator, so a failing case can be repeated. */
function randomCourses(seed: number): SolverCourse[] {
  const next = (max: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % max
  }
  return Array.from({ length: 2 + next(4) }, (_, index) => ({
    name: `Ders ${index}`,
    sections: Array.from({ length: 1 + next(3) }, () =>
      Array.from({ length: 1 + next(2) }, (_, part) => {
        const start = 540 + 60 * next(6)
        return { day: part * 2 + next(2), start, end: start + 60 * (1 + next(3)) }
      }),
    ),
  }))
}

describe('solve', () => {
  it('leaves out overlapping sections', () => {
    const result = solve([course('A', 'Pzt 9-11', 'Sal 9-11'), course('B', 'Pzt 10-12')], NONE)
    expect(result.best.map((timetable) => timetable.choice)).toEqual([[1, 0]])
  })

  it('allows a class to start when another ends', () => {
    expect(solve([course('A', 'Pzt 9-11'), course('B', 'Pzt 11-12')], NONE).total).toBe(1)
  })

  it('finds the same timetables as trying every combination', () => {
    let feasible = 0
    for (let seed = 1; seed <= 400; seed++) {
      const courses = randomCourses(seed)
      const expected = bruteForce(courses)
      const result = solve(courses, NONE)
      expect(result.total, `seed ${seed}`).toBe(expected.length)
      expect(isFeasible(courses), `seed ${seed}`).toBe(expected.length > 0)
      for (const { choice } of result.best) expect(expected).toContain(String(choice))
      if (expected.length > 0) feasible++
    }
    expect(feasible).toBeGreaterThan(50)
    expect(feasible).toBeLessThan(350)
  })

  it('puts the free day before everything else', () => {
    const courses = [course('A', 'Cum 9-11', 'Pzt 9-11'), course('B', 'Cum 11-12', 'Sal 9-10')]
    expect(solve(courses, NONE).best[0]!.choice).toEqual([0, 0])
    const [first] = solve(courses, { ...NONE, freeDays: [4] }).best
    expect(first).toMatchObject({ choice: [1, 1], days: 2, busyFreeDays: [] })
  })

  it('weighs fewer days against fewer gaps as asked', () => {
    const courses = [course('A', 'Pzt 9-10'), course('B', 'Pzt 15-16', 'Sal 9-10')]
    expect(solve(courses, { ...NONE, priority: 'days' }).best[0]).toMatchObject({ days: 1, gaps: 300 })
    expect(solve(courses, { ...NONE, priority: 'gaps' }).best[0]).toMatchObject({ days: 2, gaps: 0 })
  })

  it('reports the days that start too early', () => {
    const courses = [course('A', 'Pzt 8-9', 'Sal 10-11'), course('B', 'Çar 8-9')]
    expect(solve(courses, { ...NONE, earliest: 540 }).best[0]).toMatchObject({
      choice: [1, 0],
      earlyDays: [2],
    })
  })

  it('says when it stopped before seeing everything', () => {
    const courses = [course('A', 'Pzt 9-10', 'Sal 9-10', 'Çar 9-10'), course('B', 'Per 9-10', 'Cum 9-10')]
    expect(solve(courses, NONE, 4)).toMatchObject({ total: 4, complete: false })
    expect(solve(courses, NONE)).toMatchObject({ total: 6, complete: true })
  })
})

describe('findConflict', () => {
  it('is empty when a timetable exists', () => {
    expect(findConflict([course('A', 'Pzt 9-10'), course('B', 'Sal 9-10')])).toEqual([])
  })

  it('names the pair and leaves the other courses out', () => {
    const courses = [course('A', 'Pzt 9-11'), course('B', 'Sal 9-10'), course('C', 'Pzt 10-12', 'Pzt 9-10')]
    expect(findConflict(courses)).toEqual([0, 2])
  })

  it('finds three courses that only clash together', () => {
    const two = ['Pzt 9-11', 'Sal 9-11']
    expect(findConflict([course('A', ...two), course('B', ...two), course('C', ...two)])).toEqual([0, 1, 2])
  })

  it('always returns a group that fits once any course is removed', () => {
    let checked = 0
    for (let seed = 1; seed <= 400; seed++) {
      const courses = randomCourses(seed)
      const group = findConflict(courses).map((index) => courses[index]!)
      if (group.length === 0) continue
      checked++
      expect(isFeasible(group)).toBe(false)
      for (const left of group) expect(isFeasible(group.filter((other) => other !== left))).toBe(true)
    }
    expect(checked).toBeGreaterThan(50)
  })
})
