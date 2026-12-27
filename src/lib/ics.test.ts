import { expect, it } from 'vitest'
import { toCalendar } from './ics'

const NOW = new Date('2026-02-01T10:00:00.500Z')

it('writes a weekly event from the first matching day to the end of the term', () => {
  // 11 February 2026 is a Wednesday, so Monday classes start on the 16th.
  const calendar = toCalendar(
    [{ name: 'Matematik', section: '2', meetings: [{ day: 0, start: 540, end: 650 }] }],
    '2026-02-11',
    '2026-05-29',
    NOW,
  )
  expect(calendar).toContain('DTSTAMP:20260201T100000Z\r\n')
  expect(calendar).toContain('DTSTART;TZID=Europe/Istanbul:20260216T090000\r\n')
  expect(calendar).toContain('DTEND;TZID=Europe/Istanbul:20260216T105000\r\n')
  expect(calendar).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20260529T205959Z\r\n')
})

it('starts on the first day itself when it matches', () => {
  const classes = [{ name: 'A', section: '1', meetings: [{ day: 2, start: 540, end: 600 }] }]
  expect(toCalendar(classes, '2026-02-11', '2026-05-29', NOW)).toContain(
    'DTSTART;TZID=Europe/Istanbul:20260211T',
  )
})

it('leaves out a class whose day never comes', () => {
  const classes = [{ name: 'A', section: '1', meetings: [{ day: 1, start: 540, end: 600 }] }]
  expect(toCalendar(classes, '2026-02-11', '2026-02-13', NOW)).not.toContain('VEVENT')
})

it('escapes text and keeps lines within 75 bytes', () => {
  const name = 'Çağdaş Türk; Öğretim, Şema \\ ' + 'ığüşöç'.repeat(20)
  const calendar = toCalendar(
    [{ name, section: '1', meetings: [{ day: 2, start: 540, end: 600 }] }],
    '2026-02-11',
    '2026-05-29',
  )
  for (const line of calendar.split('\r\n'))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(calendar.replaceAll('\r\n ', '')).toContain('SUMMARY:Çağdaş Türk\\; Öğretim\\, Şema \\\\ ığüşöç')
})
