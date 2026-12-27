export const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const
export const SHORT_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const

export interface Meeting {
  day: number // 0 = Monday
  start: number // minutes after midnight
  end: number
}

export type ParsedMeetings =
  { meetings: Meeting[]; error?: undefined } | { meetings?: undefined; error: string }

const DAY_NAMES = [
  ['pazartesi', 'pzt', 'pts'],
  ['sali', 'sal'],
  ['carsamba', 'car', 'crs'],
  ['persembe', 'per', 'prs'],
  ['cuma', 'cum'],
  ['cumartesi', 'cmt', 'cts'],
  ['pazar', 'paz'],
]

const PART = /^([\p{L}.\s/]+?)\s*(\d{1,2})(?:[:.]?(\d{2}))?\s*[-–]\s*(\d{1,2})(?:[:.]?(\d{2}))?$/u

/** Reads "Pzt 09:00-11:50, Çar 13:00-14:50"; several days may share one time ("Sal Per 10:00-11:50"). */
export function parseMeetings(text: string): ParsedMeetings {
  const parts = text
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) return { error: 'Gün ve saat yaz. Örnek: Pzt 09:00-11:50' }

  const meetings: Meeting[] = []
  for (const part of parts) {
    const match = PART.exec(part)
    if (!match) return { error: `"${part}" anlaşılmadı. Örnek: Pzt 09:00-11:50` }
    const start = toMinutes(match[2]!, match[3])
    const end = toMinutes(match[4]!, match[5])
    if (start === null || end === null) return { error: `"${part}" geçerli bir saat değil` }
    if (end <= start) return { error: `"${part}" başlamadan bitiyor` }
    for (const name of match[1]!.split(/[\s./]+/).filter(Boolean)) {
      const day = DAY_NAMES.findIndex((names) => names.includes(toAscii(name)))
      if (day < 0) return { error: `"${name}" bir gün adı değil` }
      meetings.push({ day, start, end })
    }
  }
  if (meetings.some((a, i) => meetings.slice(i + 1).some((b) => overlaps(a, b)))) {
    return { error: 'Şubenin kendi saatleri birbiriyle çakışıyor' }
  }
  return { meetings }
}

export function overlaps(a: Meeting, b: Meeting): boolean {
  return a.day === b.day && a.start < b.end && b.start < a.end
}

export function formatTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours > 0 && `${hours} sa`, (rest > 0 || hours === 0) && `${rest} dk`].filter(Boolean).join(' ')
}

function toMinutes(hours: string, minutes = '00'): number | null {
  const [h, m] = [Number(hours), Number(minutes)]
  return h < 24 && m < 60 ? h * 60 + m : null
}

function toAscii(name: string): string {
  return name.toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '')
}
