import { useMemo, useState } from 'react'
import { parsePasted } from '../lib/paste'
import type { Course } from '../lib/plan'

export function PasteBox({ onAdd }: { onAdd: (courses: Course[]) => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const { courses, rejected } = useMemo(() => parsePasted(text), [text])
  const sectionCount = courses.reduce((sum, course) => sum + course.sections.length, 0)

  const add = () => {
    onAdd(courses)
    setText('')
    setOpen(false)
  }

  return (
    <details className="paste" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Listeden yapıştır</summary>
      <label className="field">
        <span>Excel'den kopyala ya da her satıra bir şube yaz: ders, şube, saatler</span>
        <textarea
          rows={6}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={'Veri Yapıları 1 Pzt 09:00-11:50\nVeri Yapıları 2 Çar 13:00-15:50'}
          spellCheck={false}
        />
      </label>
      {rejected.length > 0 && (
        <div className="paste-rejected">
          <p>Bu satırlar anlaşılmadı, eklenmeyecek:</p>
          <ul>
            {rejected.map((row, index) => (
              <li key={index}>{row}</li>
            ))}
          </ul>
        </div>
      )}
      <button onClick={add} disabled={courses.length === 0}>
        {courses.length > 0 ? `${courses.length} ders, ${sectionCount} şube ekle` : 'Ekle'}
      </button>
    </details>
  )
}
