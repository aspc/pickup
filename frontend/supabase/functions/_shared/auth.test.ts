// Run with: deno test supabase/functions/_shared/auth.test.ts --allow-env
import {
  assertEquals,
  assertThrows,
} from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { adminKey, requireSecretKey } from './auth.ts'

const SECRET = 'sb_secret_current'
const OTHER_SECRET = 'sb_secret_second'
const LEGACY_SERVICE_ROLE = 'eyJhbGciOiJIUzI1NiJ9.legacy.service_role'

function withEnv(env: Record<string, string | undefined>, run: () => void) {
  const saved = Object.fromEntries(
    Object.keys(env).map((name) => [name, Deno.env.get(name)]),
  )
  const apply = (values: Record<string, string | undefined>) => {
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined) Deno.env.delete(name)
      else Deno.env.set(name, value)
    }
  }
  apply(env)
  try {
    run()
  } finally {
    apply(saved)
  }
}

const projectKeys = {
  SUPABASE_SECRET_KEYS: JSON.stringify({
    default: SECRET,
    second: OTHER_SECRET,
  }),
  SUPABASE_SERVICE_ROLE_KEY: LEGACY_SERVICE_ROLE,
}

function request(headers: Record<string, string>) {
  return new Request('http://localhost/functions/v1/test', {
    method: 'POST',
    headers,
  })
}

Deno.test('accepts a secret key sent as a bearer token', () => {
  withEnv(projectKeys, () => {
    assertEquals(
      requireSecretKey(request({ Authorization: `Bearer ${SECRET}` })),
      null,
    )
  })
})

Deno.test('accepts a secret key sent in the apikey header', () => {
  withEnv(projectKeys, () => {
    assertEquals(requireSecretKey(request({ apikey: OTHER_SECRET })), null)
  })
})

Deno.test('rejects the legacy service role key', () => {
  withEnv(projectKeys, () => {
    const response = requireSecretKey(
      request({
        Authorization: `Bearer ${LEGACY_SERVICE_ROLE}`,
        apikey: LEGACY_SERVICE_ROLE,
      }),
    )
    assertEquals(response?.status, 401)
  })
})

Deno.test('rejects the publishable key and missing credentials', () => {
  withEnv(projectKeys, () => {
    assertEquals(
      requireSecretKey(request({ apikey: 'sb_publishable_public' }))?.status,
      401,
    )
    assertEquals(requireSecretKey(request({}))?.status, 401)
  })
})

Deno.test('rejects everything when no secret keys are configured', () => {
  withEnv(
    {
      SUPABASE_SECRET_KEYS: undefined,
      SUPABASE_SERVICE_ROLE_KEY: LEGACY_SERVICE_ROLE,
    },
    () => {
      const response = requireSecretKey(
        request({ Authorization: `Bearer ${LEGACY_SERVICE_ROLE}` }),
      )
      assertEquals(response?.status, 401)
    },
  )
})

Deno.test('keeps the CORS headers on the 401 response', () => {
  withEnv(projectKeys, () => {
    const response = requireSecretKey(request({}), {
      'Access-Control-Allow-Origin': '*',
    })
    assertEquals(response?.headers.get('Access-Control-Allow-Origin'), '*')
  })
})

Deno.test('adminKey prefers the key named default', () => {
  withEnv(projectKeys, () => assertEquals(adminKey(), SECRET))
})

Deno.test(
  'adminKey falls back to the first key when none is named default',
  () => {
    withEnv(
      { SUPABASE_SECRET_KEYS: JSON.stringify({ ops: OTHER_SECRET }) },
      () => assertEquals(adminKey(), OTHER_SECRET),
    )
  },
)

Deno.test('adminKey throws instead of falling back to the legacy key', () => {
  withEnv(
    {
      SUPABASE_SECRET_KEYS: undefined,
      SUPABASE_SERVICE_ROLE_KEY: LEGACY_SERVICE_ROLE,
    },
    () => {
      assertThrows(() => adminKey(), Error, 'SUPABASE_SECRET_KEYS')
    },
  )
})

Deno.test('ignores malformed SUPABASE_SECRET_KEYS', () => {
  withEnv({ SUPABASE_SECRET_KEYS: 'not json' }, () => {
    assertEquals(
      requireSecretKey(request({ Authorization: 'Bearer not json' }))?.status,
      401,
    )
    assertThrows(() => adminKey(), Error, 'SUPABASE_SECRET_KEYS')
  })
})
