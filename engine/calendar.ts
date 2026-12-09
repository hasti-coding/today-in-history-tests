export const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
] as const

// The site keeps a page for 29 February every year, so its calendar always has 366 days.
const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export type MonthDay = { month: number; day: number }
export type WallDate = MonthDay & { year: number }

const monthName = (month: number): string => {
  const name = monthNames[month - 1]
  if (name === undefined) throw new Error(`month out of range: ${month}`)
  return name
}

const lengthOf = (month: number): number => daysInMonth[month - 1] ?? 0

export const isCalendarDay = ({ month, day }: MonthDay): boolean =>
  Number.isInteger(month) && Number.isInteger(day) && day >= 1 && day <= lengthOf(month)

// "02-29" -> { month: 2, day: 29 }
export const parseMonthDay = (value: string): MonthDay => {
  const [month, day] = value.split("-").map(Number)
  return { month: month ?? Number.NaN, day: day ?? Number.NaN }
}

// "2024-02-29" -> { year: 2024, month: 2, day: 29 }
export const parseIsoDate = (value: string): WallDate => {
  const [year, month, day] = value.split("-").map(Number)
  return { year: year ?? Number.NaN, month: month ?? Number.NaN, day: day ?? Number.NaN }
}

export const toIsoDate = ({ year, month, day }: WallDate): string =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`

export const dayBefore = ({ month, day }: MonthDay): MonthDay => {
  if (day > 1) return { month, day: day - 1 }
  const previousMonth = month === 1 ? 12 : month - 1
  return { month: previousMonth, day: lengthOf(previousMonth) }
}

export const dayAfter = ({ month, day }: MonthDay): MonthDay => {
  if (day < lengthOf(month)) return { month, day: day + 1 }
  return { month: month === 12 ? 1 : month + 1, day: 1 }
}

export const monthLabel = ({ month }: MonthDay): string => monthName(month)
export const monthSlug = (date: MonthDay): string => monthLabel(date).toLowerCase()
// "February 29", the way the site prints a day
export const dayLabel = (date: MonthDay): string => `${monthLabel(date)} ${date.day}`
// "february-29", the way the site addresses a day
export const daySlug = (date: MonthDay): string => `${monthSlug(date)}-${date.day}`

export const isTimeZone = (timeZone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone })
    return true
  } catch {
    return false
  }
}

const zonedParts = (instant: Date, timeZone: string): Record<string, number> => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric"
  })
  return Object.fromEntries(
    formatter.formatToParts(instant).map((part) => [part.type, Number(part.value)])
  )
}

// The calendar date a clock on the wall shows at `instant` in `timeZone`.
export const wallClockDate = (instant: Date, timeZone: string): WallDate => {
  const parts = zonedParts(instant, timeZone)
  return { year: parts.year ?? 0, month: parts.month ?? 0, day: parts.day ?? 0 }
}

export const msUntilLocalMidnight = (instant: Date, timeZone: string): number => {
  const parts = zonedParts(instant, timeZone)
  const elapsed = (parts.hour ?? 0) * 3600 + (parts.minute ?? 0) * 60 + (parts.second ?? 0)
  return (86_400 - elapsed) * 1000
}
