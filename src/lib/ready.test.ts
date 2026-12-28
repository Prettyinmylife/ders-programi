import { expect, it } from 'vitest'
import { newCourse } from './plan'
import { readyCourses, withoutPins } from './ready'
import { solve, type Preferences } from './solver'

const NONE: Preferences = { freeDays: [], earliest: null, priority: 'days' }

it('searches only the pinned section of a course', () => {
  const course = newCourse('A', ['Pzt 9-11', 'Sal 9-11', 'Çar 9-11'])
  expect(readyCourses([course])[0]!.sectionNames).toEqual(['1', '2', '3'])
  course.pinned = course.sections[1]!.id
  expect(readyCourses([course])[0]).toMatchObject({ sectionNames: ['2'], sections: [[{ day: 1 }]] })
})

it('has no timetable when two pinned sections overlap, and has one again without the pins', () => {
  const courses = [newCourse('A', ['Pzt 9-11', 'Sal 9-11']), newCourse('B', ['Pzt 10-12', 'Çar 9-11'])]
  for (const course of courses) course.pinned = course.sections[0]!.id
  const total = (list: typeof courses) => solve(readyCourses(list), NONE).total
  expect(total(courses)).toBe(0)
  expect(total(withoutPins(courses))).toBe(3)
})

it('leaves out courses that are switched off or have no readable time', () => {
  const off = { ...newCourse('A', ['Pzt 9-11']), included: false }
  expect(readyCourses([off, newCourse('B', ['', 'yarın'])])).toEqual([])
})
