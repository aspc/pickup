import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/server/serviceRole'
import { withAuthenticatedRoute } from '@/lib/server/auth'

export const GET = withAuthenticatedRoute(async (_request) => {
  try {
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
      .order('coverage_start', {
        ascending: false,
      })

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
