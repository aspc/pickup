// lib/servicePeriodUtils.ts

import type { ServicePeriod, TripDirection } from '@/types/servicePeriod'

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
