import { useEffect, useRef } from 'react'
import { newCourse, newSection, type Course, type Section } from '../lib/plan'
import { parseMeetings } from '../lib/time'

interface Props {
  courses: Course[]
  hues: Map<string, number>
  chosen: Map<string, string>
  onChange: (courses: Course[]) => void
}

export function CourseList({ courses, hues, chosen, onChange }: Props) {
  const focusNext = useRef<string | null>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!focusNext.current) return
    list.current?.querySelector<HTMLInputElement>(`[data-id="${focusNext.current}"]`)?.focus()
    focusNext.current = null
  })

  const update = (id: string, change: Partial<Course>) =>
    onChange(courses.map((course) => (course.id === id ? { ...course, ...change } : course)))

  const updateSection = (course: Course, id: string, change: Partial<Section>) =>
    update(course.id, {
      sections: course.sections.map((section) => (section.id === id ? { ...section, ...change } : section)),
    })

  const addSection = (course: Course) => {
    const section = newSection(course.sections.length)
    focusNext.current = section.id
    update(course.id, { sections: [...course.sections, section] })
  }

  const addCourse = () => {
    const course = newCourse()
    focusNext.current = course.id
    onChange([...courses, course])
  }

  return (
    <div className="courses" ref={list}>
      {courses.map((course) => (
        <section
          key={course.id}
          className={course.included ? 'course' : 'course course-off'}
          style={{ '--hue': hues.get(course.id) }}
        >
          <div className="course-head">
            <input
              type="checkbox"
              checked={course.included}
              onChange={(event) => update(course.id, { included: event.target.checked })}
              aria-label={`${course.name || 'Ders'} programa girsin`}
            />
            <input
              className="course-name"
              data-id={course.id}
              value={course.name}
              onChange={(event) => update(course.id, { name: event.target.value })}
              placeholder="Dersin adı"
              aria-label="Dersin adı"
              maxLength={80}
            />
            <button
              className="quiet"
              onClick={() => onChange(courses.filter((other) => other !== course))}
              aria-label={`${course.name || 'Ders'} sil`}
            >
              Sil
            </button>
          </div>

          {course.included && (
            <div className="sections">
              {course.sections.map((section) => {
                const error = section.times.trim() ? parseMeetings(section.times).error : undefined
                const errorId = `error-${section.id}`
                const pinned = course.pinned === section.id
                const classes = [
                  'section',
                  chosen.get(course.id) === section.id && 'section-chosen',
                  course.pinned !== null && !pinned && 'section-aside',
                ]
                return (
                  <div key={section.id} className={classes.filter(Boolean).join(' ')}>
                    <input
                      className="section-name"
                      value={section.name}
                      onChange={(event) => updateSection(course, section.id, { name: event.target.value })}
                      aria-label="Şube"
                      maxLength={12}
                    />
                    <input
                      className="section-times"
                      data-id={section.id}
                      value={section.times}
                      onChange={(event) => updateSection(course, section.id, { times: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') addSection(course)
                      }}
                      placeholder="Pzt 09:00-11:50, Çar 13:00-13:50"
                      aria-label={`${section.name}. şubenin saatleri`}
                      aria-invalid={error !== undefined}
                      aria-describedby={error ? errorId : undefined}
                      maxLength={200}
                    />
                    <button
                      className="quiet pin"
                      onClick={() => update(course.id, { pinned: pinned ? null : section.id })}
                      aria-pressed={pinned}
                      aria-label={`${section.name}. şubeyi sabitle`}
                      title={pinned ? 'Sabitlemeyi kaldır' : 'Yalnız bu şubeyi kullan'}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M5 1.5h6v1.4l-1 .8v3.4l2 1.9v1.4H8.7v4L8 15.5l-.7-1.1v-4H4V9l2-1.9V3.7l-1-.8z" />
                      </svg>
                    </button>
                    <button
                      className="quiet"
                      onClick={() =>
                        update(course.id, {
                          sections: course.sections.filter((other) => other !== section),
                          pinned: pinned ? null : course.pinned,
                        })
                      }
                      aria-label={`${section.name}. şubeyi sil`}
                    >
                      ×
                    </button>
                    {error && (
                      <p className="field-error" id={errorId}>
                        {error}
                      </p>
                    )}
                  </div>
                )
              })}
              <button className="quiet add-section" onClick={() => addSection(course)}>
                Şube ekle
              </button>
            </div>
          )}
        </section>
      ))}
      <button className="add-course" onClick={addCourse}>
        Ders ekle
      </button>
    </div>
  )
}
