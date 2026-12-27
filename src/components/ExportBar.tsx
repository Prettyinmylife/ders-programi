import { useState } from 'react'
import { toCalendar, type CalendarClass } from '../lib/ics'
import { encodePlan, type Plan } from '../lib/plan'

export function ExportBar({ plan, classes }: { plan: Plan; classes: CalendarClass[] }) {
  const [message, setMessage] = useState('')
  const [firstDay, setFirstDay] = useState('')
  const [lastDay, setLastDay] = useState('')
  const datesReady = firstDay !== '' && lastDay > firstDay

  const share = async () => {
    const url = `${location.origin}${location.pathname}#p=${encodePlan(plan)}`
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Bağlantı kopyalandı.')
    } catch {
      prompt('Bağlantıyı kopyala:', url)
    }
  }

  const download = () => {
    const file = new Blob([toCalendar(classes, firstDay, lastDay)], { type: 'text/calendar' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'ders-programi.ics'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="export">
      <button onClick={share}>Bağlantıyı kopyala</button>
      <button onClick={() => print()}>Yazdır</button>
      <details>
        <summary>Takvime aktar</summary>
        <div className="export-dates">
          <label className="field">
            <span>Dönem başı</span>
            <input type="date" value={firstDay} onChange={(event) => setFirstDay(event.target.value)} />
          </label>
          <label className="field">
            <span>Dönem sonu</span>
            <input
              type="date"
              value={lastDay}
              min={firstDay}
              onChange={(event) => setLastDay(event.target.value)}
            />
          </label>
          <button onClick={download} disabled={!datesReady}>
            .ics indir
          </button>
        </div>
      </details>
      <span role="status">{message}</span>
    </div>
  )
}
