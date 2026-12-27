import { NextResponse } from 'next/server'
import { readSnapshot, saveSnapshot } from '@/lib/snapshots'
import { parseRounds, parseRound, rateByRecord } from '@/lib/westpistards.mjs'
import { BASE_FIGURES } from '@/lib/gymkhana'

export const revalidate = 3600

const BASE = 'https://westpistards-challenge.onrender.com'
const SOURCE = 'westpistards'

async function fetchHtml(path, maxAge = revalidate) {
  const res = await fetch(`${BASE}${path}`, {
    next: { revalidate: maxAge },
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
    // Closed rounds hardly ever change
    ...parseRound(await fetchHtml(`/rounds/${round.id}`, round.isOpen ? revalidate : 86400)),
    url: `${BASE}/rounds/${round.id}`,
    planUrl: `${BASE}/rounds/${round.id}/plan`,
  }
}

async function fetchLive() {
  const rounds = parseRounds(await fetchHtml('/rounds'))
  const stages = rounds.filter(r => !r.isPermanent)
  if (!stages.length) throw new Error('No rounds found, the page layout may have changed')
  const latest = stages.find(r => r.isOpen) ?? stages[0]
  const [current, permanent, ...past] = await Promise.all([
    fetchRound(latest),
    fetchRound(rounds.find(r => r.isPermanent && r.isOpen)),
    ...stages.filter(r => r !== latest).map(fetchRound),
  ])
  return { current, permanent, past: past.filter(r => r.ilRiders.length > 0), fetchedAt: new Date().toISOString() }
}

// GP8 is our base figure 8 GP, so it is rated by the same world record, not by the
// fastest rider who happened to enter
async function withRecord(data) {
  if (!data.permanent || !/GP\s*8|8\s*GP/i.test(data.permanent.name)) return data
  const saved = await readSnapshot('gymkhana-cup')
  const figure = [...(saved?.maps ?? []), ...BASE_FIGURES].find(f => f.name === '8 GP')
  return { ...data, permanent: rateByRecord(data.permanent, figure) }
}

export async function GET() {
  try {
    const data = await fetchLive()
    await saveSnapshot(SOURCE, data)
    return NextResponse.json({ ...await withRecord(data), stale: false })
  } catch (err) {
    console.error('[westpistards]', err.message)
    const saved = await readSnapshot(SOURCE)
    if (saved) return NextResponse.json({ ...await withRecord(saved), stale: true })
    // A build must not fail because of someone else's site. At runtime, throwing
    // makes Next.js keep serving the previous cached answer.
    if (process.env.NEXT_PHASE === 'phase-production-build') return NextResponse.json({ error: err.message })
    throw err
  }
}
