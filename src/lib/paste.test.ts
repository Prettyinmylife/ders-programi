import { expect, it } from 'vitest'
import { mergeCourses, parsePasted } from './paste'
import { newCourse, type Course } from './plan'

const brief = (courses: Course[]) =>
  courses.map(({ name, sections }) => [
    name,
    ...sections.map((section) => `${section.name}: ${section.times}`),
  ])

it('reads rows copied from a spreadsheet and skips the heading', () => {
  const { courses, rejected } = parsePasted(
    'Ders\tŞube\tSaat\r\n' +
      'Veri Yapıları\t1\tPzt 09:00-11:50\r\n' +
      'Veri Yapıları\t2\tÇar 13:00-15:50\r\n' +
      'Matematik\tA\tPzt 13:00-14:50, Per 13:00-13:50\r\n',
  )
  expect(brief(courses)).toEqual([
    ['Veri Yapıları', '1: Pzt 09:00-11:50', '2: Çar 13:00-15:50'],
    ['Matematik', 'A: Pzt 13:00-14:50, Per 13:00-13:50'],
  ])
  expect(rejected).toEqual([])
})

it('joins the meetings of one section, whether in rows, in columns or in one quoted cell', () => {
  const expected = [['Fizik', '1: Pzt 09:00-10:50, Çar 13:00-13:50']]
  for (const text of [
    'Fizik\t1\tPzt 09:00-10:50\nfizik\t1\tÇar 13:00-13:50',
    'Fizik\t1\tPzt 09:00-10:50\tÇar 13:00-13:50',
    'Fizik\t1\tPzt\t09:00-10:50\nFizik\t1\tÇar\t13:00-13:50',
    'Fizik\t1\t"Pzt 09:00-10:50\nÇar 13:00-13:50"',
  ]) {
    expect(brief(parsePasted(text).courses), text).toEqual(expected)
  }
})

it('reads typed lines without columns', () => {
  const { courses } = parsePasted('Veri Yapıları 2 Pzt 09:00-11:50\nİngilizce Sal Per 10-11\nWeb;1;Cum 9-12')
  expect(brief(courses)).toEqual([
    ['Veri Yapıları', '2: Pzt 09:00-11:50'],
    ['İngilizce', '1: Sal Per 10-11'],
    ['Web', '1: Cum 9-12'],
  ])
})

it('numbers the sections when the list does not', () => {
  expect(brief(parsePasted('Web\tPzt 9-11\nWeb\tSal 9-11').courses)).toEqual([
    ['Web', '1: Pzt 9-11', '2: Sal 9-11'],
  ])
})

it('shows what it could not read instead of dropping it', () => {
  const { courses, rejected } = parsePasted('Web\t1\tPzt 9-11\nStaj\t1\tilan edilecek\n\nWeb\t1\tPzt 10-12')
  expect(brief(courses)).toEqual([['Web', '1: Pzt 9-11']])
  expect(rejected).toEqual(['Staj 1 ilan edilecek', 'Web 1 Pzt 10-12'])
})

it('stays within what can be stored', () => {
  const { courses, rejected } = parsePasted(
    Array.from({ length: 45 }, (_, i) => `Ders ${i}x\t1\tPzt 9-11`).join('\n'),
  )
  expect(courses).toHaveLength(40)
  expect(rejected).toHaveLength(5)
})

it('adds only new sections to a course that is already in the list', () => {
  const existing = newCourse('Web', ['Pzt 9-11'])
  const merged = mergeCourses(
    [existing],
    parsePasted('WEB\t1\tPzt 9-11\nWEB\t2\tSal 9-11\nFizik\t1\tCum 9-10').courses,
  )
  expect(brief(merged)).toEqual([
    ['Web', '1: Pzt 9-11', '2: Sal 9-11'],
    ['Fizik', '1: Cum 9-10'],
  ])
  expect(merged[0]!.id).toBe(existing.id)
})
