import { useDeferredValue, useMemo, useState } from 'react'
import { CourseList } from './components/CourseList'
import { ExportBar } from './components/ExportBar'
import { PasteBox } from './components/PasteBox'
import { PreferenceBar } from './components/PreferenceBar'
import { MiniWeek, WeekGrid, type GridClass, type GridRange } from './components/WeekGrid'
import { mergeCourses } from './lib/paste'
import type { Plan } from './lib/plan'
import { courseHues, readyCourses, withoutPins, type ReadyCourse } from './lib/ready'
import { findConflict, isFeasible, solve, type SolverCourse, type Timetable } from './lib/solver'
import { DAYS, formatDuration, formatTime, type Meeting } from './lib/time'
import { usePlan } from './usePlan'

export function App() {
  const { plan, isSample, isShared, brokenLink, change, adoptShared, leaveLink } = usePlan()
  const [selected, setSelected] = useState(0)

  // Typing stays quick on long lists: the search runs on a copy that may lag a moment behind.
  const deferred = useDeferredValue(plan)
  const hues = useMemo(() => courseHues(plan.courses), [plan.courses])
  const ready = useMemo(() => readyCourses(deferred.courses), [deferred.courses])
  const solution = useMemo(() => solve(ready, deferred.preferences), [ready, deferred.preferences])
  const range = useMemo(() => gridRange(ready), [ready])

  const index = Math.min(selected, Math.max(0, solution.best.length - 1))
  const timetable = ready.length > 0 ? solution.best[index] : undefined
  const classes = timetable ? gridClasses(ready, timetable) : []
  const chosen = new Map(
    ready.map((course, i) => [course.id, course.sectionIds[timetable?.choice[i] ?? -1] ?? '']),
  )
  const usesWeekend = range.days.some((day) => day > 4)

  const update = (next: Plan) => {
    setSelected(0)
    change(next)
  }

  return (
    <>
      <header className="page-head">
        <h1>Ders Programı</h1>
        <p>
          Derslerini ve şubelerini yaz, çakışmayan programları gör.
          {isSample && ' Aşağıdakiler örnek; değiştir ya da hepsini sil.'}
        </p>
      </header>

      {isShared && (
        <div className="notice">
          <p>Paylaşılan bir programa bakıyorsun. Değişikliklerin kaydedilmez.</p>
          <button onClick={adoptShared}>Bunu benimki yap</button>
          <button onClick={leaveLink}>Kendi derslerime dön</button>
        </div>
      )}
      {brokenLink && (
        <div className="notice">
          <p>Bağlantı eksik ya da bozuk, açılamadı.</p>
          <button onClick={leaveLink}>Kapat</button>
        </div>
      )}

      <main>
        <aside aria-label="Dersler">
          <div className="aside-head">
            <h2>Dersler</h2>
            {plan.courses.length > 0 && (
              <button
                className="quiet"
                onClick={() => {
                  if (confirm('Bütün dersler silinsin mi?')) update({ ...plan, courses: [] })
                }}
              >
                Hepsini sil
              </button>
            )}
          </div>
          <CourseList
            courses={plan.courses}
            hues={hues}
            chosen={chosen}
            onChange={(courses) => update({ ...plan, courses })}
          />
          <PasteBox
            onAdd={(pasted) =>
              update({ ...plan, courses: mergeCourses(isSample ? [] : plan.courses, pasted) })
            }
          />
        </aside>

        <div className="result">
          <PreferenceBar
            preferences={plan.preferences}
            showWeekend={usesWeekend}
            onChange={(preferences) => update({ ...plan, preferences })}
          />

          {ready.length === 0 && (
            <div className="empty">
              <h2>Henüz ders yok</h2>
              <p>
                Bir ders ekle, altına şubelerinin gün ve saatini yaz. Örnek: Pzt 09:00-11:50, Çar 13:00-13:50
              </p>
            </div>
          )}

          {ready.length > 0 &&
            !timetable &&
            (isFeasible(readyCourses(withoutPins(deferred.courses))) ? (
              <PinConflict
                courses={ready}
                onUnpin={() => update({ ...plan, courses: withoutPins(plan.courses) })}
              />
            ) : (
              <Conflict courses={ready} />
            ))}

          {timetable && (
            <>
              <div className="summary">
                <div className="stepper">
                  <button
                    onClick={() => setSelected(index - 1)}
                    disabled={index === 0}
                    aria-label="Önceki program"
                  >
                    ‹
                  </button>
                  <h2 aria-live="polite">
                    {index + 1}. program
                    <small>
                      {solution.complete ? '' : 'en az '}
                      {solution.total.toLocaleString('tr')} seçenek
                    </small>
                  </h2>
                  <button
                    onClick={() => setSelected(index + 1)}
                    disabled={index === solution.best.length - 1}
                    aria-label="Sonraki program"
                  >
                    ›
                  </button>
                </div>
                <Facts timetable={timetable} />
              </div>
              <WeekGrid classes={classes} range={range} />
              {solution.best.length > 1 && (
                <div className="options" role="group" aria-label="Diğer programlar">
                  {solution.best.map((option, i) => (
                    <button
                      key={option.choice.join()}
                      className="option"
                      aria-pressed={i === index}
                      aria-label={`${i + 1}. program`}
                      onClick={() => setSelected(i)}
                    >
                      <MiniWeek classes={gridClasses(ready, option)} range={range} />
                      <span>
                        {option.days} gün
                        <br />
                        {formatDuration(option.gaps)} boşluk
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <ExportBar plan={plan} classes={classes} />
            </>
          )}
        </div>
      </main>

      <footer>
        <a href="https://github.com/Prettyinmylife/ders-programi">Kaynak kod</a>
      </footer>
    </>
  )
}

function Facts({ timetable }: { timetable: Timetable }) {
  const { days, gaps, firstStart, lastEnd, busyFreeDays, earlyDays } = timetable
  const names = (list: number[]) => list.map((day) => DAYS[day]).join(', ')
  return (
    <ul className="facts">
      <li>{days} gün okul</li>
      <li>{gaps === 0 ? 'boşluk yok' : `${formatDuration(gaps)} boşluk`}</li>
      <li>
        {formatTime(firstStart)}–{formatTime(lastEnd)} arası
      </li>
      {busyFreeDays.length > 0 && <li className="missed">{names(busyFreeDays)} boş kalmıyor</li>}
      {earlyDays.length > 0 && <li className="missed">{names(earlyDays)} erken başlıyor</li>}
    </ul>
  )
}

function PinConflict({ courses, onUnpin }: { courses: ReadyCourse[]; onUnpin: () => void }) {
  const group = findConflict(courses).map((index) => courses[index]!)
  return (
    <div className="empty" role="status">
      <h2>Sabitlediğin şubelerle program çıkmıyor</h2>
      <p>
        {names(group)} bu şubelerle birlikte alınamıyor. Sabitlemeleri kaldırırsan derslerin hepsi sığıyor.
      </p>
      <button onClick={onUnpin}>Sabitlemeleri kaldır</button>
    </div>
  )
}

function Conflict({ courses }: { courses: ReadyCourse[] }) {
  const group = findConflict(courses).map((index) => courses[index]!)
  const removable = group.filter((course) => isFeasible(courses.filter((other) => other !== course)))
  return (
    <div className="empty" role="status">
      <h2>Bu dersler aynı döneme sığmıyor</h2>
      <p>
        {names(group)} birlikte alınamıyor: hangi şubeleri seçersen seç, en az ikisi çakışıyor.
        {removable.length > 0
          ? ' Birini listeden çıkarırsan kalan derslerin hepsi sığar.'
          : ' Başka çakışmalar da var; birini çıkarmak tek başına yetmez.'}
      </p>
    </div>
  )
}

function names(courses: ReadyCourse[]): string {
  return new Intl.ListFormat('tr', { type: 'conjunction' }).format(
    courses.map((course) => course.name || 'Adsız ders'),
  )
}

/** One range for every timetable, so the grid does not jump while stepping through them. */
function gridRange(courses: SolverCourse[]): GridRange {
  const meetings: Meeting[] = courses.flatMap((course) => course.sections.flat())
  const lastDay = Math.max(4, ...meetings.map((meeting) => meeting.day))
  return {
    days: Array.from({ length: lastDay + 1 }, (_, day) => day),
    from: Math.floor(Math.min(540, ...meetings.map((meeting) => meeting.start)) / 60) * 60,
    to: Math.ceil(Math.max(960, ...meetings.map((meeting) => meeting.end)) / 60) * 60,
  }
}

function gridClasses(courses: ReadyCourse[], timetable: Timetable): GridClass[] {
  return courses.map((course, i) => ({
    id: course.id,
    name: course.name,
    section: course.sectionNames[timetable.choice[i]!]!,
    hue: course.hue,
    meetings: course.sections[timetable.choice[i]!]!,
  }))
}
