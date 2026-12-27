import { describe, expect, it } from 'vitest'
import { formatDuration, formatTime, parseMeetings } from './time'

describe('parseMeetings', () => {
  it('reads several meetings', () => {
    expect(parseMeetings('Pzt 09:00-11:50, Çar 13:00-14:50').meetings).toEqual([
      { day: 0, start: 540, end: 710 },
      { day: 2, start: 780, end: 890 },
    ])
  })

  it.each([
    ['Pazartesi 9.00-10.50'],
    ['pzt 0900-1050'],
    ['PZT 09:00 – 10:50'],
    ['Pts. 9-10:50'],
    ['  pzt 09:00-10:50 ; '],
  ])('accepts %s', (text) => {
    expect(parseMeetings(text).meetings).toEqual([{ day: 0, start: 540, end: 650 }])
  })

  it('knows every day, with and without Turkish letters', () => {
    for (const text of [
      'Pzt Sal Çar Per Cum Cmt Paz 9-10',
      'pazartesi sali carsamba persembe cuma cumartesi pazar 9-10',
    ]) {
      expect(parseMeetings(text).meetings?.map((meeting) => meeting.day)).toEqual([0, 1, 2, 3, 4, 5, 6])
    }
    expect(parseMeetings('SALI 9-10').meetings?.[0]?.day).toBe(1)
  })

  it.each([
    ['', 'Gün ve saat yaz'],
    ['Pzt', 'anlaşılmadı'],
    ['Pzr 9-10', 'bir gün adı değil'],
    ['Pzt 25:00-26:00', 'geçerli bir saat değil'],
    ['Pzt 9:75-10:00', 'geçerli bir saat değil'],
    ['Pzt 11:00-09:00', 'başlamadan bitiyor'],
    ['Pzt 09:00-11:00, Pzt 10:00-12:00', 'birbiriyle çakışıyor'],
  ])('explains what is wrong with "%s"', (text, message) => {
    expect(parseMeetings(text).error).toContain(message)
  })
})

it('formats times and durations', () => {
  expect(formatTime(545)).toBe('09:05')
  expect([0, 50, 60, 130].map(formatDuration)).toEqual(['0 dk', '50 dk', '1 sa', '2 sa 10 dk'])
})
