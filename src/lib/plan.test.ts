import { expect, it } from 'vitest'
import { decodePlan, encodePlan, readPlan, samplePlan, type Plan } from './plan'
import { parseMeetings } from './time'

const withoutIds = (plan: Plan | null) =>
  JSON.parse(JSON.stringify(plan, (key, value) => (key === 'id' || key === 'pinned' ? undefined : value)))

it('survives a round trip through a link, Turkish letters included', () => {
  const plan = samplePlan()
  plan.courses[0]!.included = false
  plan.courses[1]!.pinned = plan.courses[1]!.sections[1]!.id
  const encoded = encodePlan(plan)
  expect(encoded).toMatch(/^[\w-]+$/)
  const decoded = decodePlan(encoded)!
  expect(withoutIds(decoded)).toEqual(withoutIds(plan))
  expect(decoded.courses[0]!.pinned).toBeNull()
  expect(decoded.courses[1]!.pinned).toBe(decoded.courses[1]!.sections[1]!.id)
})

it('opens links made before sections could be pinned, and ignores a pin that points nowhere', () => {
  const sections = [{ name: '1', times: 'Pzt 9-11' }]
  const plan = readPlan({
    courses: [{ sections }, { sections, pinned: 7 }, { sections, pinned: 'x' }],
    preferences: {},
  })
  expect(plan!.courses.map((course) => course.pinned)).toEqual([null, null, null])
})

it('rejects a broken link', () => {
  for (const encoded of ['', '%%%', 'abc', btoa('null'), btoa('{"courses":[1],"preferences":{}}')]) {
    expect(decodePlan(encoded)).toBeNull()
  }
})

it('repairs odd values instead of trusting them', () => {
  const plan = readPlan({
    courses: [{ name: 5, sections: [{ name: 'x'.repeat(500), times: null }, 'çöp'] }],
    preferences: { freeDays: [9, 4, '1'], earliest: -5, priority: 'hepsi' },
  })
  expect(plan!.preferences).toEqual({ freeDays: [4], earliest: null, priority: 'days' })
  expect(plan!.courses[0]).toMatchObject({ name: '', included: true, sections: [{ times: '' }] })
  expect(plan!.courses[0]!.sections[0]!.name).toHaveLength(200)
})

it('has a sample without typing errors', () => {
  for (const { sections } of samplePlan().courses) {
    for (const { times } of sections) expect(parseMeetings(times).error).toBeUndefined()
  }
})
