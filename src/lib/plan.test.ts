import { expect, it } from 'vitest'
import { decodePlan, encodePlan, readPlan, samplePlan, type Plan } from './plan'
import { parseMeetings } from './time'

const withoutIds = (plan: Plan | null) =>
  JSON.parse(JSON.stringify(plan, (key, value) => (key === 'id' ? undefined : value)))

it('survives a round trip through a link, Turkish letters included', () => {
  const plan = samplePlan()
  plan.courses[0]!.included = false
  const encoded = encodePlan(plan)
  expect(encoded).toMatch(/^[\w-]+$/)
  expect(withoutIds(decodePlan(encoded))).toEqual(withoutIds(plan))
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
