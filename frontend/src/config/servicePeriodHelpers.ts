import { type DateRange, type TripDirection } from '@/config/servicePeriods'
import {
  getServicePeriods,
  type ServicePeriod,
} from '@/lib/server/getServicePeriods'

function parseCalendarDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function isDateInRange(date: string, range?: DateRange): boolean {
  if (!date || !range) {
    return false
  }

  const target = parseCalendarDate(date)
  const start = parseCalendarDate(range.start)
  const end = parseCalendarDate(range.end)

  return target >= start && target <= end
}

function expandDateRangeToMMDD(range: DateRange): string[] {
  const dates: string[] = []
  const cursor = parseCalendarDate(range.start)
  const end = parseCalendarDate(range.end)

  while (cursor <= end) {
    const month = String(cursor.getMonth() + 1).padStart(2, '0')
    const day = String(cursor.getDate()).padStart(2, '0')
    dates.push(`${month}-${day}`)
    cursor.setDate(cursor.getDate() + 1)
  }

  return dates
}

export async function getDerivedCoveredDates(): Promise<{
  outbound: string[]
  inbound: string[]
}> {
  const periods = await getServicePeriods()

  const outbound = new Set<string>()
  const inbound = new Set<string>()

  for (const period of periods) {
    const range = {
      start: period.coverage_start,
      end: period.coverage_end,
    }

    const dates = expandDateRangeToMMDD(range)

    if (period.outbound) {
      dates.forEach((date) => outbound.add(date))
    }

    if (period.inbound) {
      dates.forEach((date) => inbound.add(date))
    }
  }

  return {
    outbound: Array.from(outbound).sort(),
    inbound: Array.from(inbound).sort(),
  }
}

export async function isDateCovered(
  date: string,
  toAirport: boolean,
): Promise<boolean> {
  // Subsidy eligibility is tied to the configured service period year.
  // The derived MM-DD lists remain available for legacy year-agnostic consumers.

  return await isDirectionAllowedForDate(date, toAirport)
}

export async function getPeriodForDate(
  date: string,
): Promise<ServicePeriod | undefined> {
  if (!date) {
    return undefined
  }

  const periods = await getServicePeriods()

  return periods.find((period: ServicePeriod) =>
    isDateInRange(date, {
      start: period.coverage_start,
      end: period.coverage_end,
    }),
  )
}

function getAllowedDirectionsForPeriodAndDate(
  date: string,
  period: ServicePeriod,
): TripDirection[] {
  const directions: TripDirection[] = []

  const isCovered = isDateInRange(date, {
    start: period.coverage_start,
    end: period.coverage_end,
  })

  if (!isCovered) {
    return directions
  }

  if (period.outbound) {
    directions.push('outbound')
  }

  if (period.inbound) {
    directions.push('inbound')
  }

  return directions
}

export async function getAllowedDirectionsForDate(
  date: string,
): Promise<TripDirection[]> {
  if (!date) {
    return []
  }

  const periods = await getServicePeriods()

  const directions = new Set<TripDirection>()

  for (const period of periods) {
    for (const direction of getAllowedDirectionsForPeriodAndDate(
      date,
      period,
    )) {
      directions.add(direction)
    }
  }

  return ['outbound', 'inbound'].filter((direction) =>
    directions.has(direction as TripDirection),
  ) as TripDirection[]
}

export async function isDirectionAllowedForDate(
  date: string,
  toAirport: boolean,
): Promise<boolean> {
  const direction: TripDirection = toAirport ? 'outbound' : 'inbound'

  const allowedDirections = await getAllowedDirectionsForDate(date)

  return allowedDirections.includes(direction)
}

export async function isInSubsidizedWindow(
  date: string,
  toAirport: boolean,
): Promise<boolean> {
  return isDateCovered(date, toAirport)
}

export async function isFlightPastDeadline(
  flightDate: string,
  now: Date = new Date(),
): Promise<{
  isPastDeadline: boolean
  periodName?: string
  deadline?: Date
}> {
  if (!flightDate) {
    return { isPastDeadline: false }
  }

  const period = await getPeriodForDate(flightDate)

  if (!period) {
    return { isPastDeadline: false }
  }

  const deadlineDate = new Date(period.deadline)

  return {
    isPastDeadline: now > deadlineDate,
    periodName: period.name,
    deadline: deadlineDate,
  }
}

export function formatDeadlineForDisplay(deadline: string): string {
  const deadlineDate = new Date(deadline)
  const weekday = deadlineDate.toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'long',
  })
  const datePart = deadlineDate.toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const timePart = deadlineDate.toLocaleTimeString('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })

  return `${weekday}, ${datePart} at ${timePart} PT`
}

function formatShortDateRange(range: DateRange): string {
  const start = parseCalendarDate(range.start)
  const end = parseCalendarDate(range.end)
  const startMonth = start.toLocaleDateString('en-US', { month: 'long' })
  const endMonth = end.toLocaleDateString('en-US', { month: 'long' })
  const startDay = start.getDate()
  const endDay = end.getDate()

  if (range.start === range.end) {
    return `${startMonth} ${startDay}`
  }

  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}`
  }

  return `${startMonth} ${startDay}-${endMonth} ${endDay}`
}

export function formatCoverageWindowForDisplay(
  period: ServicePeriod,
): string[] {
  const directions = [
    period.outbound && 'Outbound',
    period.inbound && 'Inbound',
  ]
    .filter(Boolean)
    .join(', ')

  return [
    `${directions}: ${formatShortDateRange({
      start: period.coverage_start,
      end: period.coverage_end,
    })}`,
  ]
}
