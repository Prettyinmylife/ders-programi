import type { Preferences } from './solver'

export interface Section {
  id: string
  name: string
  times: string
}

export interface Course {
  id: string
  name: string
  included: boolean
  /** Id of the only section the search may use, or null to try them all. */
  pinned: string | null
  sections: Section[]
}

export interface Plan {
  courses: Course[]
  preferences: Preferences
}

export const EMPTY_PLAN: Plan = {
  courses: [],
  preferences: { freeDays: [], earliest: null, priority: 'days' },
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function newSection(index: number, times = ''): Section {
  return { id: newId(), name: String(index + 1), times }
}

export function newCourse(name = '', times: string[] = ['']): Course {
  return {
    id: newId(),
    name,
    included: true,
    pinned: null,
    sections: times.map((text, index) => newSection(index, text)),
  }
}

export function samplePlan(): Plan {
  return {
    courses: [
      newCourse('Veri Yapıları', ['Pzt 09:00-11:50', 'Çar 13:00-15:50', 'Cum 09:00-11:50']),
      newCourse('Web Programlama', ['Pzt 10:00-12:50', 'Sal 13:00-15:50']),
      newCourse('Veritabanı', ['Sal 09:00-10:50, Per 09:00-09:50', 'Çar 09:00-11:50']),
      newCourse('Matematik', ['Pzt 13:00-14:50, Per 13:00-13:50', 'Sal 10:00-12:50', 'Cum 13:00-15:50']),
      newCourse('İşletim Sistemleri', ['Çar 09:00-11:50', 'Per 10:00-12:50']),
      newCourse('İngilizce', ['Pzt 15:00-16:50', 'Sal 16:00-17:50', 'Çar 16:00-17:50']),
    ],
    preferences: { freeDays: [4], earliest: null, priority: 'days' },
  }
}

export const MAX_COURSES = 40
export const MAX_SECTIONS = 40
export const MAX_TEXT = 200

/** Shared links and stored data come from outside, so every field is checked before it is used. */
export function readPlan(value: unknown): Plan | null {
  if (!isRecord(value) || !Array.isArray(value.courses) || !isRecord(value.preferences)) return null
  const courses = value.courses.slice(0, MAX_COURSES).map((course: unknown): Course | null => {
    if (!isRecord(course) || !Array.isArray(course.sections)) return null
    const sections = course.sections
      .slice(0, MAX_SECTIONS)
      .filter(isRecord)
      .map((section) => ({ id: newId(), name: text(section.name), times: text(section.times) }))
    // Ids are made anew, so the pinned section travels as its position in the list.
    const pinned = sections[typeof course.pinned === 'number' ? course.pinned : -1]?.id ?? null
    return { id: newId(), name: text(course.name), included: course.included !== false, pinned, sections }
  })
  if (courses.includes(null)) return null
  const { freeDays, earliest, priority } = value.preferences
  return {
    courses: courses as Course[],
    preferences: {
      freeDays: Array.isArray(freeDays) ? [0, 1, 2, 3, 4, 5, 6].filter((day) => freeDays.includes(day)) : [],
      earliest: typeof earliest === 'number' && earliest >= 0 && earliest < 1440 ? earliest : null,
      priority: priority === 'gaps' ? 'gaps' : 'days',
    },
  }
}

/** The form that is stored and shared; `readPlan` turns it back into a plan. */
export function writePlan(plan: Plan): unknown {
  return {
    preferences: plan.preferences,
    courses: plan.courses.map(({ name, included, pinned, sections }) => {
      const position = sections.findIndex((section) => section.id === pinned)
      return {
        name,
        included,
        ...(position >= 0 && { pinned: position }),
        sections: sections.map((section) => ({ name: section.name, times: section.times })),
      }
    }),
  }
}

export function encodePlan(plan: Plan): string {
  const bytes = new TextEncoder().encode(JSON.stringify(writePlan(plan)))
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function decodePlan(encoded: string): Plan | null {
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return readPlan(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, MAX_TEXT) : ''
}
