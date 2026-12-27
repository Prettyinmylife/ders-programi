import type { Meeting } from './time'

export interface CalendarClass {
  name: string
  section: string
  meetings: Meeting[]
}

const DAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

// Türkiye has stayed at UTC+3 since 2016, so one fixed offset describes the zone.
const TIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Istanbul',
  'BEGIN:STANDARD',
  'DTSTART:20160907T000000',
  'TZOFFSETFROM:+0300',
  'TZOFFSETTO:+0300',
  'TZNAME:+03',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** Weekly events from the first to the last day of the term. Dates are "YYYY-MM-DD". */
export function toCalendar(
  classes: CalendarClass[],
  firstDay: string,
  lastDay: string,
  now = new Date(),
): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const events = classes.flatMap(({ name, section, meetings }, course) =>
    meetings.flatMap((meeting, index) => {
      const date = firstDateOn(meeting.day, firstDay)
      if (date > lastDay) return []
      return [
        'BEGIN:VEVENT',
        `UID:${course}-${index}-${compact(firstDay)}@ders-programi`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=Europe/Istanbul:${compact(date)}T${clock(meeting.start)}`,
        `DTEND;TZID=Europe/Istanbul:${compact(date)}T${clock(meeting.end)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${DAY_CODES[meeting.day]};UNTIL=${compact(lastDay)}T205959Z`,
        `SUMMARY:${escape(name)}`,
        `DESCRIPTION:${escape(`Şube ${section}`)}`,
        'END:VEVENT',
      ]
    }),
  )
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ders-programi//TR',
    ...TIMEZONE,
    ...events,
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

function firstDateOn(day: number, from: string): string {
  const date = new Date(`${from}T00:00:00Z`)
  const weekday = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() + ((day - weekday + 7) % 7))
  return date.toISOString().slice(0, 10)
}

function compact(date: string): string {
  return date.replaceAll('-', '')
}

function clock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}00`
}

function escape(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
}

/** The format limits a line to 75 bytes; longer ones continue on the next line after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder()
  let result = ''
  let length = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (length + size > 75) {
      result += '\r\n '
      length = 1
    }
    result += char
    length += size
  }
  return result
}
