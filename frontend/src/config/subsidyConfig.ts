//const derivedCoveredDates = getDerivedCoveredDates()

/** Allowed dates for outbound rides (to_airport true), MM-DD year-agnostic */
//export const COVERED_DATES_OUTBOUND: string[] = derivedCoveredDates.outbound

/** Allowed dates for inbound rides (to_airport false), MM-DD year-agnostic */
//export const COVERED_DATES_INBOUND: string[] = derivedCoveredDates.inbound

/** Min riders for subsidy by airport */
export const AIRPORT_MIN_RIDERS: Record<string, number> = {
  LAX: 3,
  ONT: 2,
}

export const DEFAULT_AIRPORT_MIN_RIDERS = 3

export const ALLOWED_SCHOOL = 'Pomona'
