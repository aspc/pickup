/** @jest-environment node */

import {
  formatCoverageWindowForDisplay,
  formatDeadlineForDisplay,
  getAllowedDirectionsForDate,
  getDerivedCoveredDates,
  isDateCovered,
  isDirectionAllowedForDate,
  isFlightPastDeadline,
} from '@/config/servicePeriodHelpers'

import {
  getServicePeriods,
  type ServicePeriod,
} from '@/lib/server/getServicePeriods'

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  cache: (fn: any) => fn,
}))

jest.mock('@/lib/server/getServicePeriods')

const mockGetServicePeriods = jest.mocked(getServicePeriods)

const mockPeriods: ServicePeriod[] = [
  {
    id: 'spring-2026-outbound',
    name: 'Spring Break',
    coverage_start: '2026-03-13',
    coverage_end: '2026-03-15',
    outbound: true,
    inbound: false,
    deadline: '2026-03-06T23:59:59-08:00',
  },
  {
    id: 'spring-2026-inbound',
    name: 'Spring Break',
    coverage_start: '2026-03-20',
    coverage_end: '2026-03-22',
    outbound: false,
    inbound: true,
    deadline: '2026-03-06T23:59:59-08:00',
  },
]

beforeEach(() => {
  jest.clearAllMocks()
  mockGetServicePeriods.mockResolvedValue(mockPeriods)
})

describe('getDerivedCoveredDates', () => {
  it('builds outbound and inbound MM-DD lists', async () => {
    const dates = await getDerivedCoveredDates()

    expect(dates.outbound).toEqual(['03-13', '03-14', '03-15'])

    expect(dates.inbound).toEqual(['03-20', '03-21', '03-22'])
  })
})

describe('getAllowedDirectionsForDate', () => {
  it('returns outbound directions', async () => {
    expect(await getAllowedDirectionsForDate('2026-03-14')).toEqual([
      'outbound',
    ])
  })

  it('returns inbound directions', async () => {
    expect(await getAllowedDirectionsForDate('2026-03-21')).toEqual(['inbound'])
  })

  it('returns empty array for uncovered dates', async () => {
    expect(await getAllowedDirectionsForDate('2026-03-18')).toEqual([])
  })

  it('returns empty array for blank dates', async () => {
    expect(await getAllowedDirectionsForDate('')).toEqual([])
  })
})

describe('isDateCovered', () => {
  it('recognizes outbound coverage', async () => {
    expect(await isDateCovered('2026-03-14', true)).toBe(true)

    expect(await isDateCovered('2026-03-14', false)).toBe(false)
  })

  it('recognizes inbound coverage', async () => {
    expect(await isDateCovered('2026-03-21', false)).toBe(true)

    expect(await isDateCovered('2026-03-21', true)).toBe(false)
  })

  it('returns false for uncovered dates', async () => {
    expect(await isDateCovered('2026-03-18', true)).toBe(false)

    expect(await isDateCovered('2026-03-18', false)).toBe(false)
  })
})

describe('isDirectionAllowedForDate', () => {
  it('maps toAirport=true to outbound', async () => {
    expect(await isDirectionAllowedForDate('2026-03-14', true)).toBe(true)

    expect(await isDirectionAllowedForDate('2026-03-14', false)).toBe(false)
  })

  it('maps toAirport=false to inbound', async () => {
    expect(await isDirectionAllowedForDate('2026-03-21', false)).toBe(true)

    expect(await isDirectionAllowedForDate('2026-03-21', true)).toBe(false)
  })
})

describe('isFlightPastDeadline', () => {
  it('returns false before deadline', async () => {
    const result = await isFlightPastDeadline(
      '2026-03-14',
      new Date('2026-03-05T12:00:00-08:00'),
    )

    expect(result).toEqual({
      isPastDeadline: false,
      periodName: 'Spring Break',
      deadline: new Date('2026-03-06T23:59:59-08:00'),
    })
  })

  it('returns true after deadline', async () => {
    const result = await isFlightPastDeadline(
      '2026-03-14',
      new Date('2026-03-07T12:00:00-08:00'),
    )

    expect(result.isPastDeadline).toBe(true)
    expect(result.periodName).toBe('Spring Break')
  })

  it('does not enforce deadlines outside coverage windows', async () => {
    expect(await isFlightPastDeadline('2026-02-01', new Date())).toEqual({
      isPastDeadline: false,
    })
  })

  it('returns false for blank dates', async () => {
    expect(await isFlightPastDeadline('')).toEqual({
      isPastDeadline: false,
    })
  })

  it('treats the exact deadline instant as not past', async () => {
    const result = await isFlightPastDeadline(
      '2026-03-14',
      new Date('2026-03-06T23:59:59-08:00'),
    )

    expect(result.isPastDeadline).toBe(false)
  })
})

describe('formatDeadlineForDisplay', () => {
  it('formats deadlines in PT', () => {
    expect(formatDeadlineForDisplay('2026-03-06T23:59:59-08:00')).toBe(
      'Friday, March 6, 2026 at 11:59 PM PT',
    )
  })
})

describe('formatCoverageWindowForDisplay', () => {
  it('formats outbound coverage windows', () => {
    expect(formatCoverageWindowForDisplay(mockPeriods[0])).toEqual([
      'Outbound: March 13-15',
    ])
  })

  it('formats inbound coverage windows', () => {
    expect(formatCoverageWindowForDisplay(mockPeriods[1])).toEqual([
      'Inbound: March 20-22',
    ])
  })
})
