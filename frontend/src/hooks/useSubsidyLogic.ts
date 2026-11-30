'use client'

import {
  AIRPORT_MIN_RIDERS,
  ALLOWED_SCHOOL,
  DEFAULT_AIRPORT_MIN_RIDERS,
} from '@/config/subsidyConfig'

import { isInSubsidizedWindow } from '@/lib/servicePeriodUtils'

import type { ServicePeriod } from '@/types/servicePeriod'

import { useCallback, useMemo } from 'react'

export interface ComputeSubsidyInput {
  /** Ride date YYYY-MM-DD */
  date: string
  /** true = outbound (to airport), false = inbound (from airport) */
  toAirport: boolean
  airport: string
  riderCount: number
  /** School for each rider (e.g. from Users). All must be allowed school for subsidy. */
  riderSchools: (string | null | undefined)[]
  /** If Connect, no voucher regardless of subsidy */
  uberType?: string | null
}

export interface ComputeSubsidyResult {
  subsidized: boolean
  covered: boolean
  /** True when subsidized and covered and not Connect - voucher can be assigned */
  assignVoucher: boolean
  /**
   * When assignVoucher is false, human-readable reasons (e.g. delay flow).
   * Empty when assignVoucher is true.
   */
  voucherBlockers: string[]
}

/**
 * Subsidy logic: matching, vouchers, persistence.
 * A ride/group is subsidized only when:
 * 1. Airport threshold: group size >= min for that airport (e.g. LAX 3, ONT 2)
 * 2. School: every rider from allowed school (e.g. Pomona)
 * 3. Covered: ride date + direction in allowed list
 * Connect rides never get vouchers.
 */
export function useSubsidyLogic(servicePeriods: ServicePeriod[]) {
  const isDateCoveredFn = useCallback(
    (date: string, toAirport: boolean) =>
      isInSubsidizedWindow(date, toAirport, servicePeriods),
    [servicePeriods],
  )

  const computeGroupSubsidized = useCallback(
    (input: ComputeSubsidyInput): ComputeSubsidyResult => {
      const { date, toAirport, airport, riderCount, riderSchools, uberType } =
        input

      const covered = isDateCoveredFn(date, toAirport)

      const minRiders =
        AIRPORT_MIN_RIDERS[airport] ?? DEFAULT_AIRPORT_MIN_RIDERS

      const meetsThreshold = riderCount >= minRiders

      const allAllowedSchool = riderSchools.every(
        (s) => (s ?? '').trim() === ALLOWED_SCHOOL,
      )

      const subsidized = meetsThreshold && allAllowedSchool && covered

      const isConnect = uberType?.toLowerCase() === 'connect'

      const assignVoucher = subsidized && covered && !isConnect

      const voucherBlockers: string[] = []

      if (!assignVoucher) {
        if (isConnect) {
          voucherBlockers.push(
            'Contingency vouchers are not applied to Uber Connect rides.',
          )
        }

        if (!allAllowedSchool) {
          const schoolLabel =
            riderSchools.map((s) => (s ?? '').trim()).find(Boolean) ??
            'not on file'

          voucherBlockers.push(
            `ASPC subsidy vouchers are only for ${ALLOWED_SCHOOL} riders (your school: ${schoolLabel}).`,
          )
        }

        if (!covered) {
          voucherBlockers.push(
            toAirport
              ? 'Your new ride date is outside the subsidized travel dates for trips to the airport.'
              : 'Your new ride date is outside the subsidized travel dates for trips from the airport.',
          )
        }

        if (!meetsThreshold) {
          voucherBlockers.push(
            `Subsidized rides need at least ${minRiders} rider(s) in the same Uber at ${airport}; after this delay you are solo until you join a group.`,
          )
        }
      }

      return {
        subsidized,
        covered,
        assignVoucher,
        voucherBlockers,
      }
    },
    [isDateCoveredFn],
  )

  return useMemo(
    () => ({
      isDateCovered: isDateCoveredFn,
      computeGroupSubsidized,
      config: {
        AIRPORT_MIN_RIDERS,
        ALLOWED_SCHOOL,
      },
    }),
    [isDateCoveredFn, computeGroupSubsidized],
  )
}
