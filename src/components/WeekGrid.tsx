import type { Meeting } from '../lib/time'
import { DAYS, formatTime, SHORT_DAYS } from '../lib/time'

export interface GridClass {
  id: string
  name: string
  section: string
  hue: number
  meetings: Meeting[]
}

export interface GridRange {
  days: number[]
  from: number
  to: number
}

export function WeekGrid({ classes, range }: { classes: GridClass[]; range: GridRange }) {
  const hours = Array.from({ length: (range.to - range.from) / 60 }, (_, index) => range.from + index * 60)
  return (
    <div className="week" style={{ '--days': range.days.length, '--hours': hours.length }}>
      <div className="week-hours" aria-hidden="true">
        {hours.map((hour) => (
          <span key={hour}>{formatTime(hour)}</span>
        ))}
      </div>
      {range.days.map((day) => (
        <section key={day} className="week-day" aria-label={DAYS[day]}>
          <h3>
            <span className="day-long">{DAYS[day]}</span>
            <span className="day-short">{SHORT_DAYS[day]}</span>
          </h3>
          <ol className="week-column">
            {blocksOn(day, classes, range).map(({ item, meeting, style }) => (
              <li key={`${item.id}-${meeting.start}`} className="block" style={style}>
                <strong>{item.name || 'Adsız ders'}</strong>
                <span className="block-time">
                  {formatTime(meeting.start)}–{formatTime(meeting.end)}
                </span>
                <span className="block-section">Şube {item.section}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

/** The same week without text, small enough to compare several side by side. */
export function MiniWeek({ classes, range }: { classes: GridClass[]; range: GridRange }) {
  return (
    <span className="mini" aria-hidden="true">
      {range.days.map((day) => (
        <span key={day} className="mini-day">
          {blocksOn(day, classes, range).map(({ item, meeting, style }) => (
            <span key={`${item.id}-${meeting.start}`} className="mini-block" style={style} />
          ))}
        </span>
      ))}
    </span>
  )
}

function blocksOn(day: number, classes: GridClass[], { from, to }: GridRange) {
  const percent = (minutes: number) => `${(100 * minutes) / (to - from)}%`
  return classes
    .flatMap((item) =>
      item.meetings.filter((meeting) => meeting.day === day).map((meeting) => ({ item, meeting })),
    )
    .sort((a, b) => a.meeting.start - b.meeting.start)
    .map(({ item, meeting }) => ({
      item,
      meeting,
      style: {
        top: percent(meeting.start - from),
        height: percent(meeting.end - meeting.start),
        '--hue': item.hue,
      },
    }))
}
