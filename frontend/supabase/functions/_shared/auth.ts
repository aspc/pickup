// These functions are internal: they are called by the Next.js admin API routes (which check the
// admin role first), by database triggers and by cron, all with one of the project's secret API keys
// (sb_secret_...). The publishable key is public (it ships in the browser bundle), so it must never be
// enough to trigger an email. The legacy service_role JWT is deliberately never accepted or used, so
// disabling the legacy API keys in the dashboard fully retires it.

const encoder = new TextEncoder()

function timingSafeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a)
  const right = encoder.encode(b)
  if (left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i]
  return diff === 0
}

/**
 * The project's secret API keys by name. Supabase injects them into every function as
 * SUPABASE_SECRET_KEYS (a JSON object), and keeps it current when keys are created or deleted.
 */
function secretKeys(): Map<string, string> {
  try {
    const parsed = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    return new Map(
      Object.entries(parsed ?? {}).filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === 'string' && entry[1].length > 0,
      ),
    )
  } catch {
    return new Map()
  }
}

/** The secret key the functions use for their own database access. */
export function adminKey(): string {
  const keys = secretKeys()
  const key = keys.get('default') ?? keys.values().next().value
  if (!key) {
    throw new Error(
      'No secret API key available: SUPABASE_SECRET_KEYS is empty. Create a secret key under Project Settings -> API Keys.',
    )
  }
  return key
}

/** Returns a 401 response unless the request carries one of the project's secret keys, otherwise null. */
export function requireSecretKey(
  req: Request,
  headers: Record<string, string> = {},
): Response | null {
  const bearer = (req.headers.get('Authorization') ?? '').replace(
    /^Bearer\s+/i,
    '',
  )
  const presented = [req.headers.get('apikey') ?? '', bearer].filter(Boolean)
  const accepted = [...secretKeys().values()]

  if (
    presented.some((token) =>
      accepted.some((key) => timingSafeEqual(token, key)),
    )
  ) {
    return null
  }

  return new Response(
    JSON.stringify({ success: false, error: 'Unauthorized' }),
    {
      status: 401,
      headers: { ...headers, 'Content-Type': 'application/json' },
    },
  )
}
