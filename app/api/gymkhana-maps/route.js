import { NextResponse } from 'next/server'
import { BASE_FIGURES, FIGURES_CHECKED_AT } from '@/lib/gymkhana'
import { readSnapshot, saveSnapshot } from '@/lib/snapshots'

export const revalidate = 86400

const SOURCE = 'gymkhana-cup'

async function fetchFigure({ name, id }) {
  const res = await fetch(`https://gymkhana-cup.ru/competitions/figure?id=${id}`, {
    next: { revalidate },
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; moto-gymkhana-il; bot)' },
    // This route is prerendered: a hanging request would fail the whole build
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${name}`)
  const html = await res.text()
  const imageUrl = html.match(/toggle-content[\s\S]*?<img src="([^"]+)"/)?.[1]
  const worldRecordStr = html.match(/World record[\s\S]*?(\d{2}:\d{2}\.\d{2})/)?.[1]
  if (!worldRecordStr) throw new Error(`No record found for ${name}, the page layout may have changed`)
  const [min, sec] = worldRecordStr.split(':').map(Number)
  return { worldRecordStr, worldRecord: min * 60 + sec, ...(imageUrl && { imageUrl }) }
}

// → { maps: all five figures, fetchedAt, stale }. Figures that could not be read
// keep their last saved values, or the ones in the code if nothing was saved.
export async function GET() {
  const live = await Promise.all(BASE_FIGURES.map(f => fetchFigure(f).catch(err => {
    console.error(`[${SOURCE}]`, err.message)
    return null
  })))
  const stale = live.includes(null)
  const saved = stale ? await readSnapshot(SOURCE) : null
  const maps = BASE_FIGURES.map((figure, i) => ({
    ...figure,
    ...(live[i] ?? saved?.maps?.find(m => m.name === figure.name)),
  }))
  const fetchedAt = stale ? saved?.fetchedAt ?? FIGURES_CHECKED_AT : new Date().toISOString()
  if (!stale) await saveSnapshot(SOURCE, { maps, fetchedAt })
  return NextResponse.json({ maps, fetchedAt, stale })
}
