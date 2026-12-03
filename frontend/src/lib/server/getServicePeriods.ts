// lib/server/getservicePeriods.ts

import { createServiceRoleClient } from '@/lib/server/serviceRole'
import { cache } from 'react'

export interface ServicePeriod {
  id: string
  name: string
  outbound: boolean
  inbound: boolean
  coverage_start: string
  coverage_end: string
  deadline: string
}

export const getServicePeriods = cache(async () => {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from('ServicePeriod')
    .select(
      `
      id,
      name,
      outbound,
      inbound,
      coverage_start,
      coverage_end,
      deadline
    `,
    )
    .order('coverage_start', { ascending: false })

  if (error) {
    throw error
  }

  return data
})
