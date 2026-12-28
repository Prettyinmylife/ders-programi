import { useEffect, useState } from 'react'
import { decodePlan, readPlan, samplePlan, writePlan, type Plan } from './lib/plan'

const STORAGE_KEY = 'ders-programi'
const LINK_PREFIX = '#p='

/** The plan on screen. A plan opened from a link is kept apart, so it never overwrites the visitor's own. */
export function usePlan() {
  const [stored, setStored] = useState(readStored)
  const [sample] = useState(samplePlan)
  const [shared, setShared] = useState<Plan | null>(readLink)
  const [brokenLink, setBrokenLink] = useState(() => location.hash.startsWith(LINK_PREFIX) && !readLink())

  useEffect(() => {
    const onHashChange = () => {
      const plan = readLink()
      if (plan) setShared(plan)
      setBrokenLink(location.hash.startsWith(LINK_PREFIX) && !plan)
    }
    addEventListener('hashchange', onHashChange)
    return () => removeEventListener('hashchange', onHashChange)
  }, [])

  const save = (plan: Plan) => {
    setStored(plan)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(writePlan(plan)))
    } catch {
      // Storage can be full or switched off; the page still works for this visit.
    }
  }

  const leaveLink = () => {
    history.replaceState(null, '', location.pathname)
    setShared(null)
    setBrokenLink(false)
  }

  return {
    plan: shared ?? stored ?? sample,
    isSample: shared === null && stored === null,
    isShared: shared !== null,
    brokenLink,
    change: shared ? setShared : save,
    adoptShared: () => {
      if (shared) save(shared)
      leaveLink()
    },
    leaveLink,
  }
}

function readLink(): Plan | null {
  return location.hash.startsWith(LINK_PREFIX) ? decodePlan(location.hash.slice(LINK_PREFIX.length)) : null
}

function readStored(): Plan | null {
  try {
    return readPlan(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return null
  }
}
