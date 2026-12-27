import type { Preferences } from '../lib/solver'
import { DAYS, formatTime, SHORT_DAYS } from '../lib/time'

const STARTS = [540, 570, 600, 660, 720, 780]

interface Props {
  preferences: Preferences
  showWeekend: boolean
  onChange: (preferences: Preferences) => void
}

export function PreferenceBar({ preferences, showWeekend, onChange }: Props) {
  const { freeDays, earliest, priority } = preferences
  const days = showWeekend ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4]
  const toggle = (day: number) =>
    onChange({
      ...preferences,
      freeDays: freeDays.includes(day) ? freeDays.filter((other) => other !== day) : [...freeDays, day],
    })

  return (
    <div className="preferences">
      <fieldset>
        <legend>Boş kalsın</legend>
        <div className="day-toggles">
          {days.map((day) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={freeDays.includes(day)}
                onChange={() => toggle(day)}
                aria-label={DAYS[day]}
              />
              <span>{SHORT_DAYS[day]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>En erken ders</span>
        <select
          value={earliest ?? ''}
          onChange={(event) =>
            onChange({ ...preferences, earliest: event.target.value ? Number(event.target.value) : null })
          }
        >
          <option value="">Fark etmez</option>
          {STARTS.map((start) => (
            <option key={start} value={start}>
              {formatTime(start)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Önce</span>
        <select
          value={priority}
          onChange={(event) =>
            onChange({ ...preferences, priority: event.target.value === 'gaps' ? 'gaps' : 'days' })
          }
        >
          <option value="days">Az gün</option>
          <option value="gaps">Az boşluk</option>
        </select>
      </label>
    </div>
  )
}
