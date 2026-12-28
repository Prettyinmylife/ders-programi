import { MAX_COURSES, MAX_SECTIONS, MAX_TEXT, newCourse, newId, type Course } from './plan'
import { parseMeetings } from './time'

export interface Pasted {
  courses: Course[]
  /** Rows that hold something but could not be read, as they were pasted. */
  rejected: string[]
}

interface Row {
  name: string
  section: string
  times: string
}

/**
 * Reads rows copied from a spreadsheet or typed one per line: course, section, times. The columns are
 * recognised by what is in them, so extra columns and a separate day column do no harm.
 */
export function parsePasted(text: string): Pasted {
  const courses = new Map<string, Course>()
  const rejected: string[] = []
  splitRows(text).forEach((cells, index) => {
    const row = readCells(cells)
    if (row && addRow(courses, row)) return
    const isHeading = index === 0 && !/\d/.test(cells.join(''))
    if (!isHeading) rejected.push(cells.join(' ').replaceAll('\n', ' '))
  })
  return { courses: [...courses.values()], rejected }
}

/** Adds pasted courses to a list; a course that is already there only gets the sections it does not have. */
export function mergeCourses(courses: Course[], pasted: Course[]): Course[] {
  const merged = [...courses]
  for (const course of pasted) {
    const index = merged.findIndex((other) => keyOf(other.name) === keyOf(course.name))
    if (index < 0) {
      merged.push(course)
      continue
    }
    const { sections } = merged[index]!
    const added = course.sections.filter(
      (section) => !sections.some((other) => other.name === section.name && other.times === section.times),
    )
    merged[index] = { ...merged[index]!, sections: [...sections, ...added].slice(0, MAX_SECTIONS) }
  }
  return merged.slice(0, MAX_COURSES)
}

/** Several rows of one section are its several meetings; rows without a section name are sections of their own. */
function addRow(courses: Map<string, Course>, { name, section, times }: Row): boolean {
  const key = keyOf(name)
  const course = courses.get(key) ?? { ...newCourse(name), sections: [] }
  const same = section ? course.sections.find((other) => other.name === section) : undefined
  if (same) {
    const joined = `${same.times}, ${times}`
    if (joined.length > MAX_TEXT || !parseMeetings(joined).meetings) return false
    same.times = joined
  } else {
    if (course.sections.length === MAX_SECTIONS || times.length > MAX_TEXT) return false
    course.sections.push({ id: newId(), name: section || String(course.sections.length + 1), times })
  }
  if (!courses.has(key) && courses.size === MAX_COURSES) return false
  courses.set(key, course)
  return true
}

function readCells(cells: string[]): Row | null {
  if (cells.length === 1) return readLine(cells[0]!)
  const times: string[] = []
  const rest: string[] = []
  for (let i = 0; i < cells.length; i++) {
    const [cell, next] = [cells[i]!, cells[i + 1]]
    if (isTimes(cell)) {
      times.push(cell)
    } else if (next && !isTimes(next) && isTimes(`${cell} ${next}`)) {
      times.push(`${cell} ${next}`) // the day and the hours in columns of their own
      i++
    } else {
      rest.push(cell)
    }
  }
  return toRow(rest[0], rest[1], times.join(', '))
}

/** "Veri Yapıları 2 Pzt 09:00-11:50": the times are the longest ending that reads as times. */
function readLine(line: string): Row | null {
  const words = line.split(/\s+/)
  const start = words.findIndex((_, index) => index > 0 && isTimes(words.slice(index).join(' ')))
  if (start < 0) return null
  const name = words.slice(0, start)
  const section = name.length > 1 && /^\d{1,3}$/.test(name.at(-1)!) ? name.pop() : undefined
  return toRow(name.join(' '), section, words.slice(start).join(' '))
}

function toRow(name: string | undefined, section: string | undefined, times: string): Row | null {
  if (!name || !isTimes(times)) return null
  return {
    name: name.slice(0, 80),
    section: section && section.length <= 12 ? section : '',
    times: times.replace(/\s*\n\s*/g, ', '),
  }
}

/** Spreadsheets separate cells with tabs and put a cell that holds a line break in quotes. */
function splitRows(text: string): string[][] {
  const separator = text.includes('\t') ? '\t' : text.includes('|') ? '|' : ';'
  const cell = new RegExp(`(?:"((?:[^"]|"")*)"|([^${separator}\\n]*))([${separator}\\n]|$)`, 'gy')
  const rows: string[][] = []
  let row: string[] = []
  for (const [, quoted, plain, end] of text.replace(/\r\n?/g, '\n').matchAll(cell)) {
    row.push((quoted?.replaceAll('""', '"') ?? plain ?? '').trim())
    if (end === separator) continue
    rows.push(row.filter(Boolean))
    row = []
  }
  return rows.filter((cells) => cells.length > 0)
}

function isTimes(text: string): boolean {
  return parseMeetings(text).meetings !== undefined
}

function keyOf(name: string): string {
  return name.trim().toLocaleLowerCase('tr')
}
