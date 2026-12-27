import { createClient } from '@supabase/supabase-js'

// Server only. The last good answers from other sites, for when they are down.
// Without the service key (local builds, CI, previews) nothing is saved or read.
function table() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return key ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key).from('external_snapshots') : null
}

// The timeouts keep a slow database from failing the build
export async function saveSnapshot(source, payload) {
  const { error } = await table()?.upsert({ source, payload, fetched_at: payload.fetchedAt })
    .abortSignal(AbortSignal.timeout(10_000)) ?? {}
  if (error) console.error(`[${source}] snapshot not saved:`, error.message)
}

export async function readSnapshot(source) {
  const { data } = await table()?.select('payload').eq('source', source)
    .abortSignal(AbortSignal.timeout(10_000)).maybeSingle() ?? {}
  return data?.payload ?? null
}
