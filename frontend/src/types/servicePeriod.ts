// types/servicePeriod.ts

export type ServicePeriod = {
  id: string
  name: string
  outbound: boolean
  inbound: boolean
  coverage_start: string
  coverage_end: string
  deadline: string
}

export type TripDirection = 'outbound' | 'inbound'
