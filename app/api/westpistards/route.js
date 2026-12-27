import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { parseRounds, parseRound } from '@/lib/westpistards.mjs'

export const revalidate = 3600

const BASE = 'https://westpistards-challenge.onrender.com'
const SOURCE = 'westpistards'

async function fetchHtml(path) {
  const res = await fetch(`${BASE}${path}`, {
    next: { revalidate },
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; moto-gymkhana-il; bot)', 'Accept-Language': 'fr' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`)
  return res.text()
}

async function fetchRound(round) {
  if (!round) return null
  return {
    ...round,
    ...parseRound(await fetchHtml(`/rounds/${round.id}`)),
    url: `${BASE}/rounds/${round.id}`,
    planUrl: `${BASE}/rounds/${round.id}/plan`,
  }
}

async function fetchLive() {
  const rounds = parseRounds(await fetchHtml('/rounds'))
  const stages = rounds.filter(r => !r.isPermanent)
  if (!stages.length) throw new Error('No rounds found, the page layout may have changed')
  const [current, permanent] = await Promise.all([
    fetchRound(stages.find(r => r.isOpen) ?? stages[0]),
    fetchRound(rounds.find(r => r.isPermanent && r.isOpen)),
  ])
  return { current, permanent, fetchedAt: new Date().toISOString() }
}

// The site sleeps and has no API, so the last good answer is kept in the database.
// Returns null where the service key is absent (local builds, CI, previews).
function snapshots() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return key ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key).from('external_snapshots') : null
}

export async function GET() {
  try {
    const data = await fetchLive()
    const { error } = await snapshots()?.upsert({ source: SOURCE, payload: data, fetched_at: data.fetchedAt })
      .abortSignal(AbortSignal.timeout(10_000)) ?? {}
    if (error) console.error('[westpistards] snapshot not saved:', error.message)
    return NextResponse.json({ ...data, stale: false })
  } catch (err) {
    console.error('[westpistards]', err.message)
    const { data } = await snapshots()?.select('payload').eq('source', SOURCE)
      .abortSignal(AbortSignal.timeout(10_000)).maybeSingle() ?? {}
    if (data) return NextResponse.json({ ...data.payload, stale: true })
    // A build must not fail because of someone else's site. At runtime, throwing
    // makes Next.js keep serving the previous cached answer.
    if (process.env.NEXT_PHASE === 'phase-production-build') return NextResponse.json({ error: err.message })
    throw err
  }
}
