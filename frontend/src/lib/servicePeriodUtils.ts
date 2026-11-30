// lib/servicePeriodUtils.ts

import type { ServicePeriod, TripDirection } from '@/types/servicePeriod'

export interface DateRange {
  start: string
  end: string
}

function parseCalendarDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function isDateInRange(
  date: string,
  range: {
    start: string
    end: string
  },
): boolean {
  return date >= range.start && date <= range.end
}

export function getPeriodForDate(
  date: string,
  periods: ServicePeriod[],
): ServicePeriod | undefined {
  if (!date) {
    return undefined
  }

  return periods.find((period) =>
    isDateInRange(date, {
      start: period.coverage_start,
      end: period.coverage_end,
    }),
  )
}

export function getAllowedDirectionsForDate(
  date: string,
  periods: ServicePeriod[],
): TripDirection[] {
  const period = getPeriodForDate(date, periods)

  if (!period) {
    return []
  }

  const directions: TripDirection[] = []

  if (period.outbound) {
    directions.push('outbound')
  }

  if (period.inbound) {
    directions.push('inbound')
  }

  return directions
}

export function isDirectionAllowedForDate(
  date: string,
  toAirport: boolean,
  periods: ServicePeriod[],
): boolean {
  const direction: TripDirection = toAirport ? 'outbound' : 'inbound'

  return getAllowedDirectionsForDate(date, periods).includes(direction)
}

export function isInSubsidizedWindow(
  date: string,
  toAirport: boolean,
  periods: ServicePeriod[],
): boolean {
  return isDirectionAllowedForDate(date, toAirport, periods)
}

export function isFlightPastDeadline(
  flightDate: string,
  periods: ServicePeriod[],
  now: Date = new Date(),
): {
  isPastDeadline: boolean
  periodName?: string
  deadline?: Date
} {
  const period = getPeriodForDate(flightDate, periods)

  if (!period) {
    return {
      isPastDeadline: false,
    }
  }

  const deadline = new Date(period.deadline)

  return {
    isPastDeadline: now > deadline,
    periodName: period.name,
    deadline,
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
