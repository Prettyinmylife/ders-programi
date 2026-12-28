import type { Course } from './plan'
import type { SolverCourse } from './solver'
import { parseMeetings } from './time'

export interface ReadyCourse extends SolverCourse {
  id: string
  hue: number
  sectionIds: string[]
  sectionNames: string[]
}

/** Evenly spread hues that stay apart for neighbours in the list. */
export function courseHues(courses: Course[]): Map<string, number> {
  return new Map(courses.map((course, index) => [course.id, Math.round(75 + index * 137.5) % 360]))
}

/**
 * Courses that take part in the search. Sections with missing or wrong times are left out, and so is
 * everything but the pinned section of a course that has one.
 */
export function readyCourses(courses: Course[]): ReadyCourse[] {
  const hues = courseHues(courses)
  return courses.flatMap((course) => {
    if (!course.included) return []
    const usable = course.sections.flatMap((section) => {
      if (course.pinned !== null && course.pinned !== section.id) return []
      const { meetings } = parseMeetings(section.times)
      return meetings ? [{ section, meetings }] : []
    })
    if (usable.length === 0) return []
    return [
      {
        id: course.id,
        name: course.name,
        hue: hues.get(course.id)!,
        sections: usable.map(({ meetings }) => meetings),
        sectionIds: usable.map(({ section }) => section.id),
        sectionNames: usable.map(({ section }) => section.name),
      },
    ]
  })
}

export function withoutPins(courses: Course[]): Course[] {
  return courses.map((course) => ({ ...course, pinned: null }))
}
