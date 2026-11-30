/** @jest-environment node */

import { canEditFlight } from '@/utils/flightValidation'
import { isFlightPastDeadline } from '@/lib/servicePeriodUtils'
import type { ServicePeriod } from '@/types/servicePeriod'

const SERVICE_PERIODS: ServicePeriod[] = [
  {
    id: 'spring-2026',
    name: 'Spring Break',
    outbound: true,
    inbound: true,
    coverage_start: '2026-03-08',
    coverage_end: '2026-03-26',
    deadline: '2026-03-06T23:59:59-08:00',
  },
  {
    id: 'winter-2025-outbound',
    name: 'Winter Break (Outbound)',
    outbound: true,
    inbound: false,
    coverage_start: '2025-12-09',
    coverage_end: '2025-12-13',
    deadline: '2025-12-03T23:59:59-08:00',
  },
  {
    id: 'winter-2026-return',
    name: 'Winter Break (Return)',
    outbound: false,
    inbound: true,
    coverage_start: '2026-01-17',
    coverage_end: '2026-01-21',
    deadline: '2026-01-09T23:59:59-08:00',
  },
  {
    id: 'summer-2026',
    name: 'Summer Break',
    outbound: true,
    inbound: false,
    coverage_start: '2026-05-12',
    coverage_end: '2026-05-19',
    deadline: '2026-05-06T23:59:59-07:00',
  },
]

describe('isFlightPastDeadline (flightValidation parity)', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('allows spring flights before the Mar 6 deadline', () => {
    jest.setSystemTime(new Date('2026-03-05T12:00:00-08:00'))

    expect(isFlightPastDeadline('2026-03-14', SERVICE_PERIODS)).toEqual({
      isPastDeadline: false,
      periodName: 'Spring Break',
      deadline: new Date('2026-03-06T23:59:59-08:00'),
    })
  })

  it('blocks spring flights after the Mar 6 deadline', () => {
    jest.setSystemTime(new Date('2026-03-07T12:00:00-08:00'))

    const result = isFlightPastDeadline('2026-03-14', SERVICE_PERIODS)

    expect(result.isPastDeadline).toBe(true)
    expect(result.periodName).toBe('Spring Break')
  })

  it('uses distinct winter outbound and return deadlines', () => {
    jest.setSystemTime(new Date('2025-12-04T12:00:00-08:00'))
    expect(
      isFlightPastDeadline('2025-12-10', SERVICE_PERIODS).isPastDeadline,
    ).toBe(true)

    jest.setSystemTime(new Date('2026-01-08T12:00:00-08:00'))
    expect(
      isFlightPastDeadline('2026-01-18', SERVICE_PERIODS).isPastDeadline,
    ).toBe(false)

    jest.setSystemTime(new Date('2026-01-10T12:00:00-08:00'))
    expect(
      isFlightPastDeadline('2026-01-18', SERVICE_PERIODS).isPastDeadline,
    ).toBe(true)
  })

  it('does not enforce deadlines outside buffered windows', () => {
    jest.setSystemTime(new Date('2026-06-01T12:00:00-07:00'))

    expect(isFlightPastDeadline('2026-02-01', SERVICE_PERIODS)).toEqual({
      isPastDeadline: false,
    })
    expect(isFlightPastDeadline('', SERVICE_PERIODS)).toEqual({
      isPastDeadline: false,
    })
  })
})

describe('canEditFlight (flightValidation parity)', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('returns true before deadline and false after', () => {
    jest.setSystemTime(new Date('2026-05-05T12:00:00-07:00'))
    expect(canEditFlight('2026-05-15', SERVICE_PERIODS)).toBe(true)

    jest.setSystemTime(new Date('2026-05-07T08:00:00-07:00'))
    expect(canEditFlight('2026-05-15', SERVICE_PERIODS)).toBe(false)
  })

  it('returns true for dates outside service periods', () => {
    jest.setSystemTime(new Date('2026-06-01T12:00:00-07:00'))
    expect(canEditFlight('2026-02-01', SERVICE_PERIODS)).toBe(true)
  })
})
