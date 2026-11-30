// /api/admin/service-periods/route.ts

import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/server/serviceRole'
import { withAdminRoute } from '@/lib/server/auth'

export const GET = withAdminRoute(async () => {
  try {
    const supabase = createServiceRoleClient()

    const { data, error } = await supabase
      .from('ServicePeriod')
      .select('id, name')
      .order('coverage_start', { ascending: false })

    if (error) {
      throw error
    }

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : 'Failed to load service periods',
      },
      { status: 500 },
    )
  }
})
