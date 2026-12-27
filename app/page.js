'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { useLang, LangSwitcher } from '@/lib/LangContext'
import UserMenu from '@/app/components/UserMenu'
import PlanImage from '@/app/components/PlanImage'
import { roundTitle } from '@/lib/westpistards.mjs'
import { i18n } from '@/lib/i18n'
import CompareModal from '@/app/components/CompareModal'
import { loadWorldRecords, calcClass, CLASS_COLORS } from '@/lib/gymkhana'

const BG = '#07090f'
const SURFACE = '#0c1118'
const CARD = '#101821'
const BORDER = '#1a2840'
const GREEN = '#00ff99'
const BLUE = '#1a5cff'
const TEXT = '#dce8f4'
const MUTED = '#7a90a8'
const GOLD = '#ffc947'
const YT_RED = '#ff0000'

function ytId(url) {
  if (!url) return null
  if (url.includes('watch?v=')) return url.split('v=')[1].split('&')[0]
  if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0]
  if (url.includes('/shorts/')) return url.split('/shorts/')[1].split('?')[0]
  return null
}
const SILVER = '#b8c8d4'
const BRONZE = '#cd8b4e'

export default function Home() {
  const { lang } = useLang()
  const T = i18n[lang]

  const [data, setData] = useState([])
  const [dbMaps, setDbMaps] = useState([])
  const [mapFilter, setMapFilter] = useState('')
  const [bikeFilter, setBikeFilter] = useState('')
  const [riderFilter, setRiderFilter] = useState('')
  const [modalVideo, setModalVideo] = useState(null)
  const [openDropdown, setOpenDropdown] = useState(null)
  const [expandedMaps, setExpandedMaps] = useState({})
  const [expandedPodiums, setExpandedPodiums] = useState({})
  const [copiedId, setCopiedId] = useState(null)
  const [compareRuns, setCompareRuns] = useState([])
  const [worldRecords, setWorldRecords] = useState({})

  function toggleCompare(run) {
    setCompareRuns(prev => {
      if (prev.find(r => r.id === run.id)) return prev.filter(r => r.id !== run.id)
      if (prev.length >= 2) return [prev[1], run]
      return [...prev, run]
    })
  }

  async function handleShare(r) {
    const riderName = r.riders?.name
    const time = Number(r.lap_time).toFixed(2)
    const lines = [
      `🏁 ${riderName} — ${time}s on ${r.map_name}`,
      r.bike ? `🏍 ${r.bike}` : null,
      r.youtube_url ? `📹 ${r.youtube_url}` : null,
      `https://moto-gymkhana.vercel.app/riders/${encodeURIComponent(riderName)}`,
    ].filter(Boolean).join('\n')
    try {
      if (navigator.share) { await navigator.share({ text: lines }) }
      else {
        await navigator.clipboard.writeText(lines)
        setCopiedId(r.id)
        setTimeout(() => setCopiedId(null), 2000)
      }
    } catch { /* cancelled */ }
  }

  useEffect(() => {
    supabase
      .from('results')
      .select('id, map_name, lap_time, bike, youtube_url, created_at, riders(name)')
      .eq('approved', true)
      .order('lap_time', { ascending: true })
      .then(({ data }) => setData(data || []))

    supabase
      .from('maps')
      .select('name, image_url')
      .order('name')
      .then(({ data }) => setDbMaps(data || []))
  }, [])

  useEffect(() => { loadWorldRecords().then(setWorldRecords) }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const m = params.get('map')
    if (m) setMapFilter(m)
  }, [])

  useEffect(() => {
    if (mapFilter && !mapFilter.startsWith('__')) {
      setExpandedMaps(prev => ({ ...prev, [mapFilter]: true }))
      setExpandedPodiums(prev => ({ ...prev, [mapFilter]: true }))
    }
  }, [mapFilter])

  const localData = data.filter(r => !/^Gymfun OLC/i.test(r.map_name))
  const maps = [...new Set(localData.map(r => r.map_name))].filter(Boolean).sort()
  const bikes = [...new Set(localData.map(r => r.bike))].filter(Boolean).sort()
  const riders = [...new Set(localData.map(r => r.riders?.name))].filter(Boolean).sort()

  const filteredData = localData
    .filter(r => !mapFilter || r.map_name === mapFilter)
    .filter(r => !bikeFilter || r.bike === bikeFilter)
    .filter(r => !riderFilter || r.riders?.name === riderFilter)

  // Rank of each rider's best run (unique riders only, sorted by lap_time)
  const riderRankMap = (() => {
    const seen = new Set()
    const map = {}
    let rank = 0
    for (const r of filteredData) {
      const n = r.riders?.name
      if (!n || seen.has(n)) continue
      seen.add(n)
      map[n] = rank++
    }
    return map
  })()

  const podiumMaps = mapFilter
    ? [mapFilter]
    : [...new Set(filteredData.map(r => r.map_name))].filter(Boolean).sort()

  const hasFilters = mapFilter || bikeFilter || riderFilter

  const toggleMap = (name) => setExpandedMaps(prev => ({ ...prev, [name]: !prev[name] }))
  const togglePodium = (name) => setExpandedPodiums(prev => ({ ...prev, [name]: !prev[name] }))

  return (
    <div style={{ background: '#030508', minHeight: '100vh', fontFamily: 'var(--font-geist-sans, Arial, sans-serif)' }}>
      <div style={{ maxWidth: 700, margin: '0 auto', background: BG, minHeight: '100vh', color: TEXT, boxShadow: '0 0 80px rgba(0,0,0,0.7)' }}>

        {/* HEADER */}
        <div style={{ background: `linear-gradient(180deg, #0a1020 0%, ${SURFACE} 100%)`, borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ height: 4, background: `linear-gradient(90deg, ${BLUE}, ${GREEN}, ${BLUE})` }} />
          <div style={{ textAlign: 'center', padding: '20px 16px 22px', position: 'relative' }}>
            <div style={{ position: 'absolute', top: 16, left: 16 }}><UserMenu wide align="left" /></div>
            <div style={{ position: 'absolute', top: 16, right: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <LangSwitcher />
            </div>
            <div style={{ color: BLUE, fontSize: 11, letterSpacing: 4, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>
              {T.israel}
            </div>
            <h1 style={{ margin: '0 0 5px', fontSize: 'clamp(26px, 5vw, 36px)', fontWeight: 900, color: TEXT, letterSpacing: -1 }}>
              Moto Gymkhana
            </h1>
            <p style={{ margin: '0 0 22px', color: MUTED, fontSize: 14 }}>{T.tagline}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/submit" style={{ padding: '11px 22px', background: GREEN, color: '#000', borderRadius: 10, fontWeight: 700, fontSize: 14, boxShadow: '0 0 24px rgba(0,255,153,0.3)' }}>
                {T.submit_run}
              </Link>
              <Link href="/training" style={{ padding: '11px 22px', background: 'transparent', color: TEXT, borderRadius: 10, fontWeight: 600, fontSize: 14, border: `1px solid ${BORDER}` }}>
                {T.training}
              </Link>
              <Link href="/maps" style={{ padding: '11px 22px', background: 'transparent', color: TEXT, borderRadius: 10, fontWeight: 600, fontSize: 14, border: `1px solid ${BORDER}` }}>
                🗺 {T.maps}
              </Link>
              <Link href="/news" style={{ padding: '11px 22px', background: 'transparent', color: TEXT, borderRadius: 10, fontWeight: 600, fontSize: 14, border: `1px solid ${BORDER}` }}>
                {T.news}
              </Link>
            </div>
          </div>
        </div>

        {/* FILTERS */}
        <div style={{ background: SURFACE, borderBottom: `1px solid ${BORDER}`, padding: '10px 14px' }}>
          {openDropdown && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 100 }} onClick={() => setOpenDropdown(null)} />
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <FilterDropdown
              icon="🏁"
              label={T.all_maps}
              value={mapFilter}
              options={maps}
              extraOptions={[{ value: '__OLC__', label: '🌍 OLC' }, { value: '__WP__', label: '🌍 West Pistards' }]}
              open={openDropdown === 'map'}
              onToggle={() => setOpenDropdown(openDropdown === 'map' ? null : 'map')}
              onSelect={v => { setMapFilter(v); setOpenDropdown(null) }}
              onClear={() => { setMapFilter(''); setOpenDropdown(null) }}
            />
            <FilterDropdown
              icon="🏍"
              label={T.all_bikes}
              value={bikeFilter}
              options={bikes}
              open={openDropdown === 'bike'}
              onToggle={() => setOpenDropdown(openDropdown === 'bike' ? null : 'bike')}
              onSelect={v => { setBikeFilter(v); setOpenDropdown(null) }}
              onClear={() => { setBikeFilter(''); setOpenDropdown(null) }}
            />
            <FilterDropdown
              icon="👤"
              label={T.all_riders}
              value={riderFilter}
              options={riders}
              open={openDropdown === 'rider'}
              onToggle={() => setOpenDropdown(openDropdown === 'rider' ? null : 'rider')}
              onSelect={v => { setRiderFilter(v); setOpenDropdown(null) }}
              onClear={() => { setRiderFilter(''); setOpenDropdown(null) }}
            />
            {hasFilters && (
              <button onClick={() => { setMapFilter(''); setBikeFilter(''); setRiderFilter('') }} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#ff6b6b', fontSize: 12, cursor: 'pointer', padding: '4px 8px', flexShrink: 0 }}>
                {T.clear_filters}
              </button>
            )}
          </div>
        </div>

        {/* OLC OR LOCAL SECTIONS */}
        {mapFilter === '__OLC__' ? (
          <OlcSection lang={lang} />
        ) : mapFilter === '__WP__' ? (
          <WestPistardsSection lang={lang} />
        ) : (<>

        {/* PER-MAP SECTIONS */}
        {podiumMaps.map(mapName => {
          const seenRiders = new Set()
          const top3 = filteredData
            .filter(r => r.map_name === mapName)
            .filter(r => { const n = r.riders?.name; if (!n || seenRiders.has(n)) return false; seenRiders.add(n); return true })
            .slice(0, 3)
          if (top3.length === 0) return null
          const mapImage = dbMaps.find(m => m.name === mapName)?.image_url
          const mapOpen = !!expandedMaps[mapName]
          const podiumOpen = !!expandedPodiums[mapName]

          const medals = [
            { color: GOLD, emoji: '🥇', glow: '#ffc94740' },
            { color: SILVER, emoji: '🥈', glow: '#b8c8d430' },
            { color: BRONZE, emoji: '🥉', glow: '#cd8b4e30' },
          ]
          const podiumOrder = [top3[1], top3[0], top3[2]]
            .map((r, vi) => r ? { r, medal: medals[[1, 0, 2][vi]], first: vi === 1 } : null)
            .filter(Boolean)

          return (
            <div key={mapName} style={{ borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '13px 14px' }}>
                <div style={{ flex: 1, fontWeight: 700, fontSize: 15, color: TEXT }}>🏁 {mapName}</div>
                {mapImage && (
                  <ToggleBtn active={mapOpen} onClick={() => toggleMap(mapName)}>{T.map_btn}</ToggleBtn>
                )}
                <ToggleBtn active={podiumOpen} onClick={() => togglePodium(mapName)}>{T.podium_btn}</ToggleBtn>
              </div>

              {mapOpen && mapImage && (
                <div style={{ padding: '0 14px 14px' }}>
                  <div style={{ borderRadius: 12, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
                    <Image src={mapImage} alt={`${mapName} course layout`} width={800} height={600}
                      style={{ width: '100%', height: 'auto', display: 'block' }}
                      sizes="(max-width: 700px) calc(100vw - 28px), 658px" priority={!!mapFilter} />
                  </div>
                </div>
              )}

              {podiumOpen && (
                <div style={{ padding: '0 14px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 8 }}>
                    {podiumOrder.map(({ r, medal, first }) => {
                      const vid = ytId(r.youtube_url)
                      return (
                        <div key={r.id} style={{
                          background: CARD, border: `2px solid ${medal.color}`, borderRadius: 14,
                          padding: first ? '18px 10px 12px' : '12px 10px 12px',
                          width: first ? 140 : 118, textAlign: 'center',
                          boxShadow: `0 0 28px ${medal.glow}`,
                        }}>
                          <div style={{ fontSize: first ? 34 : 26, lineHeight: 1 }}>{medal.emoji}</div>
                          <Link href={`/riders/${encodeURIComponent(r.riders?.name)}`} style={{ fontWeight: 700, fontSize: 13, marginTop: 2, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', textDecoration: 'none' }}>
                            {r.riders?.name}
                          </Link>
                          <div style={{ color: medal.color, fontSize: first ? 20 : 17, fontWeight: 800, marginTop: 3 }}>
                            {Number(r.lap_time).toFixed(2)}s
                          </div>
                          {vid && (
                            <button onClick={() => setModalVideo(vid)} style={{
                              marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                              width: '100%', padding: '5px 0',
                              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: 6, color: MUTED, fontSize: 11, cursor: 'pointer',
                            }}>
                              {T.watch_run}
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {/* RESULTS FEED */}
        <div style={{ padding: '16px 14px 32px' }}>
          {filteredData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 20px', color: MUTED }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>🏁</div>
              <div style={{ fontSize: 17, marginBottom: 8, color: TEXT }}>{T.no_results}</div>
              <Link href="/submit" style={{ color: GREEN, fontSize: 14 }}>{T.first_submit}</Link>
            </div>
          ) : (
            <>
              <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
                {T.all_runs} · {filteredData.length} {T.total}
              </div>
              {filteredData.map((r, i) => {
                const videoId = ytId(r.youtube_url)
                const riderRank = riderRankMap[r.riders?.name]
                const rankColor = riderRank === 0 ? GOLD : riderRank === 1 ? SILVER : riderRank === 2 ? BRONZE : null

                return videoId ? (
                  <div key={r.id} style={{ background: CARD, borderRadius: 14, marginBottom: 10, overflow: 'hidden', border: `1px solid ${rankColor ? rankColor + '40' : BORDER}` }}>
                    <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setModalVideo(videoId)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`} style={{ width: '100%', display: 'block', aspectRatio: '16/9', objectFit: 'cover' }} alt="Run video" />
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.05) 40%, rgba(0,0,0,0.72) 100%)' }} />
                      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -60%)', width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: 0, height: 0, borderTop: '10px solid transparent', borderBottom: '10px solid transparent', borderLeft: '18px solid #000', marginLeft: 4 }} />
                      </div>
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '10px 12px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <RankBadge rank={i + 1} color={rankColor} small />
                          <Link href={`/riders/${encodeURIComponent(r.riders?.name)}`} style={{ fontWeight: 700, fontSize: 15, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.8)', textDecoration: 'none' }}>{r.riders?.name}</Link>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {worldRecords[r.map_name] && <ClassBadge lapTime={Number(r.lap_time)} worldRecord={worldRecords[r.map_name]} />}
                          <div style={{ color: GREEN, fontWeight: 900, fontSize: 20, textShadow: '0 1px 8px rgba(0,0,0,0.9)' }}>{Number(r.lap_time).toFixed(2)}s</div>
                        </div>
                      </div>
                    </div>
                    <div style={{ padding: '9px 12px', display: 'flex', gap: 8, fontSize: 12, color: MUTED, alignItems: 'center' }}>
                      <span style={{ flex: 1 }}>🏁 {r.map_name}{r.bike ? ` · 🏍 ${r.bike}` : ''}</span>
                      <button onClick={() => handleShare(r)} style={{ background: 'none', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '3px 9px', cursor: 'pointer', color: copiedId === r.id ? GREEN : MUTED, fontSize: 12 }}>
                        {copiedId === r.id ? T.copied : '↗'}
                      </button>
                      <button onClick={() => toggleCompare(r)} style={{ background: compareRuns.find(c => c.id === r.id) ? BLUE : 'none', border: `1px solid ${compareRuns.find(c => c.id === r.id) ? BLUE : BORDER}`, borderRadius: 8, padding: '3px 9px', cursor: 'pointer', color: compareRuns.find(c => c.id === r.id) ? '#fff' : MUTED, fontSize: 12 }}>
                        ⚖
                      </button>
                    </div>
                  </div>
                ) : (
                  <div key={r.id} style={{ background: CARD, borderRadius: 12, padding: '13px 14px', marginBottom: 8, border: `1px solid ${rankColor ? rankColor + '40' : BORDER}`, borderLeft: `3px solid ${rankColor || BORDER}`, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <RankBadge rank={i + 1} color={rankColor} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, overflow: 'hidden' }}>
                        <Link href={`/riders/${encodeURIComponent(r.riders?.name)}`} style={{ fontWeight: 700, fontSize: 16, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: 'none' }}>{r.riders?.name}</Link>
                      </div>
                      <div style={{ fontSize: 12, color: MUTED, marginTop: 2, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span>🏁 {r.map_name}</span>
                        {r.bike && <span>🏍 {r.bike}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      {worldRecords[r.map_name] && <ClassBadge lapTime={Number(r.lap_time)} worldRecord={worldRecords[r.map_name]} />}
                      <div style={{ color: GREEN, fontWeight: 800, fontSize: 19 }}>{Number(r.lap_time).toFixed(2)}s</div>
                      <button onClick={() => handleShare(r)} style={{ background: 'none', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '5px 9px', cursor: 'pointer', color: copiedId === r.id ? GREEN : MUTED, fontSize: 12 }}>
                        {copiedId === r.id ? T.copied : '↗'}
                      </button>
                      <button onClick={() => toggleCompare(r)} style={{ background: compareRuns.find(c => c.id === r.id) ? BLUE : 'none', border: `1px solid ${compareRuns.find(c => c.id === r.id) ? BLUE : BORDER}`, borderRadius: 8, padding: '5px 9px', cursor: 'pointer', color: compareRuns.find(c => c.id === r.id) ? '#fff' : MUTED, fontSize: 12 }}>
                        ⚖
                      </button>
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>

        </>)}

        {/* FOOTER */}
        <footer style={{ borderTop: `1px solid ${BORDER}`, background: SURFACE, padding: '24px 16px 32px', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>{T.training_sessions}</div>
          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 6, marginBottom: 24, textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, fontSize: 14 }}>
              <span style={{ color: MUTED }}>{T.friday}</span>
              <span style={{ color: TEXT, fontWeight: 600 }}>16:00 – 19:00</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, fontSize: 14 }}>
              <span style={{ color: MUTED }}>{T.saturday}</span>
              <span style={{ color: TEXT, fontWeight: 600 }}>10:00 – 13:00</span>
            </div>
          </div>
          <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>{T.community}</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
            <FooterLink href="https://waze.com/ul/hsvbbd1mrv" label="📍 Hadera Rekevet" accent />
            <FooterLink href="https://www.facebook.com/groups/1413998699183513/?ref=share&mibextid=NSMWBT" label={T.facebook_group} />
            <FooterLink href="https://www.instagram.com/ariteme" label="📸 Instagram" />
            <FooterLink href="https://wa.me/972547263700?text=Hi%2C+I%27d+like+to+join+the+Moto+Gymkhana+WhatsApp+group" label={T.join_whatsapp} />
          </div>
          <div style={{ fontSize: 12, color: '#2a3a52', letterSpacing: 1 }}>🏁 Israeli Moto Gymkhana</div>
        </footer>
      </div>

      {/* COMPARE — floating hint when 1 run selected */}
      {compareRuns.length === 1 && (
        <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: BLUE, color: '#fff', borderRadius: 24, padding: '10px 20px', fontSize: 13, fontWeight: 600, zIndex: 500, whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
          ⚖ Select a 2nd run to compare
          <button onClick={() => setCompareRuns([])} style={{ marginLeft: 12, background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, opacity: 0.7 }}>✕</button>
        </div>
      )}

      {/* COMPARE MODAL */}
      {compareRuns.length === 2 && (
        <CompareModal runs={compareRuns} onClose={() => setCompareRuns([])} />
      )}

      {/* VIDEO MODAL */}
      {modalVideo && (
        <div onClick={() => setModalVideo(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 900, aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden' }}>
            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${modalVideo}?autoplay=1`} allow="autoplay; encrypted-media; fullscreen" allowFullScreen style={{ border: 'none', display: 'block' }} />
          </div>
        </div>
      )}
    </div>
  )
}

function ClassBadge({ lapTime, worldRecord }) {
  const cls = calcClass(lapTime, worldRecord)
  if (!cls) return null
  const c = CLASS_COLORS[cls]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      borderRadius: 5, padding: '2px 6px', fontSize: 11, fontWeight: 800,
      letterSpacing: 0.5, lineHeight: 1.4, flexShrink: 0,
    }}>
      {cls}
    </span>
  )
}

function RankBadge({ rank, color, small }) {
  return (
    <div style={{ width: small ? 26 : 34, height: small ? 26 : 34, borderRadius: small ? 6 : 9, flexShrink: 0, background: color ? `${color}20` : '#ffffff08', border: `1px solid ${color ? color + '55' : '#ffffff10'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: small ? 11 : 14, color: color || MUTED }}>
      {rank}
    </div>
  )
}

function ToggleBtn({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 12px', height: 34, borderRadius: 8, border: `1px solid ${active ? GREEN : BORDER}`, background: active ? 'rgba(0,255,153,0.1)' : 'transparent', color: active ? GREEN : MUTED, cursor: 'pointer', fontSize: 12, fontWeight: active ? 600 : 400, whiteSpace: 'nowrap' }}>
      {children} {active ? '▲' : '▼'}
    </button>
  )
}

function FilterDropdown({ icon, label, value, options, extraOptions = [], open, onToggle, onSelect, onClear }) {
  const extraOpt = extraOptions.find(o => o.value === value)
  const display = extraOpt ? extraOpt.label : value ? (value.length > 15 ? value.slice(0, 13) + '…' : value) : label
  return (
    <div style={{ position: 'relative', zIndex: open ? 200 : 'auto' }}>
      <button onClick={onToggle} style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '7px 10px', height: 34, borderRadius: 8,
        border: `1px solid ${value ? GREEN : BORDER}`,
        background: value ? 'rgba(0,255,153,0.1)' : 'rgba(255,255,255,0.03)',
        color: value ? GREEN : MUTED, cursor: 'pointer', fontSize: 12,
        fontWeight: value ? 600 : 400, whiteSpace: 'nowrap',
      }}>
        {icon} {display} <span style={{ fontSize: 9, opacity: 0.55, marginLeft: 2 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 200,
          background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10,
          minWidth: 160, maxHeight: 260, overflowY: 'auto',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}>
          <button onClick={onClear} style={{
            display: 'flex', width: '100%', textAlign: 'left', padding: '10px 14px',
            background: !value ? 'rgba(0,255,153,0.08)' : 'none',
            border: 'none', borderBottom: `1px solid ${BORDER}`,
            color: !value ? GREEN : MUTED, cursor: 'pointer', fontSize: 13,
          }}>
            {label}
          </button>
          {extraOptions.map(opt => (
            <button key={opt.value} onClick={() => onSelect(opt.value)} style={{
              display: 'flex', width: '100%', textAlign: 'left', padding: '10px 14px',
              background: value === opt.value ? 'rgba(0,255,153,0.08)' : 'none',
              border: 'none', borderBottom: `1px solid ${BORDER}`,
              color: value === opt.value ? GREEN : TEXT, cursor: 'pointer', fontSize: 13,
            }}>
              {opt.label}
            </button>
          ))}
          {options.map(opt => (
            <button key={opt} onClick={() => onSelect(opt)} style={{
              display: 'flex', width: '100%', textAlign: 'left', padding: '10px 14px',
              background: value === opt ? 'rgba(0,255,153,0.08)' : 'none',
              border: 'none', borderBottom: `1px solid ${BORDER}30`,
              color: value === opt ? GREEN : TEXT, cursor: 'pointer', fontSize: 13,
            }}>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function OlcClassBadge({ pct }) {
  const cls = calcClass(pct, 100)
  if (!cls) return null
  const c = CLASS_COLORS[cls]
  return (
    <span style={{
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      borderRadius: 5, padding: '1px 5px', fontSize: 10, fontWeight: 800, letterSpacing: 0.5,
    }}>
      {cls}
    </span>
  )
}

function YtPlayBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'inline-flex', lineHeight: 1 }}>
      <svg width="34" height="24" viewBox="0 0 34 24" xmlns="http://www.w3.org/2000/svg" style={{ opacity: 0.6 }}>
        <rect width="34" height="24" rx="6" fill="#FF0000" />
        <path d="M14 8L23 12L14 16V8Z" fill="white" />
      </svg>
    </button>
  )
}

function VideoCompareModal({ entries, onClose }) {
  // entries: [{id, name, timeStr}]
  const ref1 = useRef(null)
  const ref2 = useRef(null)
  const refs = [ref1, ref2]

  const [rawT, setRawT] = useState(['0', '0'])
  const [liveT, setLiveT] = useState([null, null])
  const [isPlaying, setIsPlaying] = useState(false)
  const seeked = useRef(false)
  const playerIdMap = useRef({})
  const seenIds = useRef([])

  const ts = rawT.map(v => Math.max(0, parseInt(v, 10) || 0))

  function cmd(ref, func, args = []) {
    ref.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      'https://www.youtube.com'
    )
  }

  useEffect(() => {
    screen.orientation?.lock?.('landscape').catch(() => {})
    document.body.style.overflow = 'hidden'
    return () => { screen.orientation?.unlock?.(); document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      refs.forEach(r => r.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'listening' }), 'https://www.youtube.com'
      ))
    }, 2500)
    const handler = (e) => {
      if (e.origin !== 'https://www.youtube.com') return
      let data; try { data = JSON.parse(e.data) } catch { return }
      const msgId = data.id
      if (msgId === undefined) return
      if (!playerIdMap.current[msgId]) {
        seenIds.current.push(msgId)
        playerIdMap.current[msgId] = seenIds.current.length === 1 ? 0 : 1
      }
      if (data.event === 'infoDelivery' && data.info?.currentTime !== undefined) {
        const secs = Math.floor(data.info.currentTime)
        const idx = playerIdMap.current[msgId]
        setLiveT(prev => { const n = [...prev]; if (n[idx] !== secs) n[idx] = secs; return n })
      }
    }
    window.addEventListener('message', handler)
    return () => { clearTimeout(timer); window.removeEventListener('message', handler) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      refs.forEach(r => cmd(r, 'pauseVideo'))
      setIsPlaying(false)
    } else {
      if (!seeked.current) {
        refs.forEach((r, i) => cmd(r, 'seekTo', [ts[i], true]))
        seeked.current = true
        setTimeout(() => refs.forEach(r => cmd(r, 'playVideo')), 150)
      } else {
        refs.forEach(r => cmd(r, 'playVideo'))
      }
      setIsPlaying(true)
    }
  }, [isPlaying, ts[0], ts[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  const restartBoth = useCallback(() => {
    seeked.current = true
    refs.forEach((r, i) => cmd(r, 'seekTo', [ts[i], true]))
    setTimeout(() => refs.forEach(r => cmd(r, 'playVideo')), 150)
    setIsPlaying(true)
  }, [ts[0], ts[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  const inputStyle = { width: 52, background: '#07090f', border: `1px solid ${BORDER}`, borderRadius: 6, padding: '4px 6px', color: TEXT, fontSize: 13, textAlign: 'center' }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 9999, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', flexShrink: 0 }}>
        <div style={{ color: TEXT, fontWeight: 700, fontSize: 14, flex: 1 }}>⚖ {entries[0]?.name} vs {entries[1]?.name}</div>
        <button onClick={onClose} style={{ background: 'none', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '5px 10px', color: MUTED, cursor: 'pointer', fontSize: 13 }}>✕</button>
      </div>

      <div style={{ display: 'flex', gap: 6, flex: 1, minHeight: 0, padding: '0 8px' }}>
        {entries.map((entry, i) => (
          <div key={entry.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ fontSize: 11, color: MUTED, padding: '3px 0', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {entry.name}{entry.timeStr ? ` · ${entry.timeStr}` : ''}
            </div>
            <iframe ref={refs[i]}
              src={`https://www.youtube.com/embed/${entry.id}?enablejsapi=1&rel=0&modestbranding=1`}
              style={{ flex: 1, border: 'none', borderRadius: 8, background: '#000', minHeight: 0, width: '100%' }}
              allow="autoplay; encrypted-media" allowFullScreen />
          </div>
        ))}
      </div>

      <div style={{ padding: '8px 12px 12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
          <button onClick={restartBoth} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8, padding: '7px 12px', color: TEXT, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>⏮ Restart</button>
          <button onClick={togglePlay} style={{ background: isPlaying ? GREEN + '22' : CARD, border: `1px solid ${isPlaying ? GREEN + '66' : BORDER}`, borderRadius: 8, padding: '7px 16px', color: isPlaying ? GREEN : TEXT, cursor: 'pointer', fontSize: 13, fontWeight: 700, minWidth: 80 }}>
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
          {entries.map((entry, i) => (
            <div key={entry.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 11, color: MUTED, fontWeight: 600 }}>{entry.name}</span>
              <span style={{ fontSize: 11, color: MUTED }}>start</span>
              <input type="text" inputMode="numeric" pattern="[0-9]*" value={rawT[i]}
                onChange={e => { seeked.current = false; setIsPlaying(false); setRawT(prev => { const n = [...prev]; n[i] = e.target.value.replace(/[^0-9]/g, ''); return n }) }}
                style={inputStyle} />
              <span style={{ fontSize: 11, color: MUTED }}>s</span>
              {liveT[i] !== null && (
                <button onClick={() => { seeked.current = false; setIsPlaying(false); setRawT(prev => { const n = [...prev]; n[i] = String(liveT[i]); return n }) }}
                  style={{ background: BLUE + '22', border: `1px solid ${BLUE}55`, borderRadius: 6, padding: '3px 7px', color: BLUE, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                  📍 {liveT[i]}s
                </button>
              )}
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'center', fontSize: 10, color: MUTED, marginTop: 6 }}>
          Play each video, pause at your sync point, tap 📍 — then ⏮ Restart plays both from those points.
        </div>
      </div>
    </div>
  )
}

function OlcRiderList({ results, loading, lang, onPlay, onCompare, compareVideos }) {
  if (loading) return <div style={{ color: MUTED, fontSize: 13, textAlign: 'center', padding: '16px 0' }}>Loading…</div>
  if (!results) return null
  if (results.error) return <div style={{ color: MUTED, fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
    {lang === 'ru' ? 'Не удалось загрузить результаты' : 'Could not load results'}
  </div>
  const { ilRiders, totalRiders, worldRecordStr } = results
  if (!ilRiders?.length) {
    return <div style={{ color: MUTED, fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
      {lang === 'ru' ? 'Нет израильских гонщиков' : 'No Israeli riders'}
    </div>
  }
  return (
    <div>
      <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }}>
        🇮🇱 Israel — {ilRiders.length} {lang === 'ru' ? 'из' : 'of'} {totalRiders} {lang === 'ru' ? 'глобально' : 'globally'}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {ilRiders.map(r => {
          const vid = ytId(r.youtubeUrl)
          const isComparing = vid && compareVideos?.some(v => v.id === vid)
          return (
            <div key={`${r.rank}-${r.name}`} style={{
              background: SURFACE, borderRadius: 10, padding: '10px 12px',
              border: `1px solid ${isComparing ? BLUE : BORDER}`, display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 8, flexShrink: 0,
                background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: TEXT, lineHeight: 1 }}>{r.rank}</span>
                <span style={{ fontSize: 9, color: MUTED, lineHeight: 1 }}>/{totalRiders}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</div>
                <div style={{ fontSize: 11, color: MUTED, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {[r.bike, r.city].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {r.pct && <OlcClassBadge pct={r.pct} />}
                  {vid && <YtPlayBtn onClick={() => onPlay(vid)} />}
                  {vid && onCompare && (
                    <button onClick={() => onCompare(vid, r.name, r.finalTimeStr)} style={{
                      background: isComparing ? BLUE : 'none', border: `1px solid ${isComparing ? BLUE : BORDER}`,
                      borderRadius: 7, padding: '4px 8px', cursor: 'pointer',
                      color: isComparing ? '#fff' : MUTED, fontSize: 12,
                    }}>⚖</button>
                  )}
                  <span style={{ color: GREEN, fontWeight: 800, fontSize: 16 }}>{r.finalTimeStr}</span>
                </div>
                {r.pct && <span style={{ fontSize: 11, color: MUTED }}>{r.pct.toFixed(2)}% {worldRecordStr ? (lang === 'ru' ? 'от рекорда' : 'of world record') : (lang === 'ru' ? 'от лидера' : 'of leader')}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Playing and comparing riders' videos, shared by the online challenge sections
function useRunVideos(lang) {
  const [modalVideo, setModalVideo] = useState(null)
  const [compareVideos, setCompareVideos] = useState([])

  function toggleCompare(vid, name, timeStr) {
    const entry = { id: vid, name, timeStr }
    setCompareVideos(prev => {
      if (prev.find(v => v.id === vid)) return prev.filter(v => v.id !== vid)
      if (prev.length >= 2) return [prev[1], entry]
      return [...prev, entry]
    })
  }

  const overlays = (
    <>
      {compareVideos.length === 1 && (
        <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: BLUE, color: '#fff', borderRadius: 24, padding: '10px 20px', fontSize: 13, fontWeight: 600, zIndex: 500, whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
          ⚖ {lang === 'ru' ? 'Выберите 2-е видео' : 'Select a 2nd video'}
          <button onClick={() => setCompareVideos([])} style={{ marginLeft: 12, background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, opacity: 0.7 }}>✕</button>
        </div>
      )}

      {compareVideos.length === 2 && (
        <VideoCompareModal entries={compareVideos} onClose={() => setCompareVideos([])} />
      )}

      {modalVideo && (
        <div onClick={() => setModalVideo(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 900, aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden' }}>
            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${modalVideo}?autoplay=1`} allow="autoplay; encrypted-media; fullscreen" allowFullScreen style={{ border: 'none', display: 'block' }} />
          </div>
        </div>
      )}
    </>
  )
  return { listProps: { onPlay: setModalVideo, onCompare: toggleCompare, compareVideos }, overlays }
}

function WestPistardsSection({ lang }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const { listProps, overlays } = useRunVideos(lang)
  const ru = lang === 'ru'

  useEffect(() => {
    fetch('/api/westpistards')
      .then(r => r.json())
      .then(answer => { if (answer.current) setData(answer); else setFailed(true) })
      .catch(() => setFailed(true))
  }, [])

  if (!data) return (
    <div style={{ padding: '64px 20px', textAlign: 'center', color: MUTED }}>
      {failed ? (ru ? 'Не удалось загрузить West Pistards' : 'Could not load West Pistards') : (ru ? 'Загрузка…' : 'Loading…')}
    </div>
  )

  const { current, permanent, past = [], stale, fetchedAt } = data
  const fmtDate = str => new Date(str.replace(' ', 'T')).toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const card = { background: CARD, borderRadius: 16, border: `1px solid ${BORDER}`, overflow: 'hidden' }

  return (
    <div style={{ padding: '16px 14px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={card}>
        <PlanImage src={current.planUrl} alt={`West Pistards ${roundTitle(current.name)}`} title={ru ? 'Открыть афишу целиком' : 'Open the full poster'} />
        <div style={{ padding: '14px 16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>West Pistards {roundTitle(current.name)}</div>
            {current.isOpen && (
              <span style={{ background: 'rgba(0,255,153,0.15)', color: GREEN, border: `1px solid ${GREEN}40`, borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 700 }}>LIVE</span>
            )}
          </div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 16 }}>
            {[current.deadline && `${ru ? 'до' : 'until'} ${fmtDate(current.deadline)}`, current.leaderTimeStr && `${ru ? 'лучшее время' : 'leader'} ${current.leaderTimeStr}`].filter(Boolean).join(' · ')}
          </div>
          <OlcRiderList results={current} lang={lang} {...listProps} />
        </div>
      </div>

      {permanent && (
        <div style={{ ...card, padding: '14px 16px 18px' }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, marginBottom: 4 }}>{ru ? 'Постоянный зачёт GP8' : 'GP8, always open'}</div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 14 }}>
            {[permanent.worldRecordStr && `${ru ? 'мировой рекорд' : 'world record'} ${permanent.worldRecordStr}`, permanent.leaderTimeStr && `${ru ? 'лучшее время в зачёте' : 'leader'} ${permanent.leaderTimeStr}`].filter(Boolean).join(' · ')}
          </div>
          <OlcRiderList results={permanent} lang={lang} {...listProps} />
        </div>
      )}

      {past.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase' }}>{ru ? 'Прошлые раунды' : 'Past rounds'}</div>
          {past.map(round => (
            <details key={round.id} style={{ ...card, borderRadius: 12 }}>
              <summary style={{ padding: '12px 14px', cursor: 'pointer', color: TEXT, fontWeight: 700, fontSize: 14 }}>
                {roundTitle(round.name)}{round.deadline && <span style={{ color: MUTED, fontWeight: 400, fontSize: 12 }}> · {fmtDate(round.deadline)}</span>}
              </summary>
              <PlanImage src={round.planUrl} alt={roundTitle(round.name)} title={ru ? 'Открыть афишу целиком' : 'Open the full poster'} />
              <div style={{ padding: '12px 14px 16px' }}><OlcRiderList results={round} lang={lang} {...listProps} /></div>
            </details>
          ))}
        </div>
      )}

      <div style={{ textAlign: 'center', fontSize: 11, color: MUTED }}>
        {ru ? 'Данные:' : 'Data from'}{' '}
        <a href={current.url} target="_blank" rel="noopener noreferrer" style={{ color: MUTED }}>West Pistards Challenge</a>
        {' · '}{stale ? fmtDate(fetchedAt) : (ru ? 'обновляются раз в час' : 'updated hourly')}
      </div>
      {overlays}
    </div>
  )
}

function OlcSection({ lang }) {
  const [rounds, setRounds] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingPast, setLoadingPast] = useState(true)
  const [resultsMap, setResultsMap] = useState({})
  const [loadingResults, setLoadingResults] = useState({})
  const [expanded, setExpanded] = useState({})
  const [showAllPast, setShowAllPast] = useState(false)
  const { listProps, overlays } = useRunVideos(lang)

  function loadResults(id, currentMap) {
    if (currentMap[id] || loadingResults[id]) return
    setLoadingResults(prev => ({ ...prev, [id]: true }))
    fetch(`/api/olc?action=results&id=${id}`)
      .then(r => r.json())
      .then(data => {
        setResultsMap(prev => ({ ...prev, [id]: data }))
        setLoadingResults(prev => ({ ...prev, [id]: false }))
      })
      .catch(() => setLoadingResults(prev => ({ ...prev, [id]: false })))
  }

  useEffect(() => {
    fetch('/api/olc?action=rounds')
      .then(r => r.json())
      .then(data => {
        const rds = data.rounds || []
        setRounds(rds)
        setLoading(false)
        const current = rds.find(r => r.isCurrent) ?? rds[0]
        const past = rds.filter(r => r.id !== current?.id)
        if (current) loadResults(current.id, {})
        Promise.allSettled(
          past.map(r => fetch(`/api/olc?action=results&id=${r.id}`).then(res => res.json()))
        ).then(results => {
          const map = {}
          past.forEach((r, i) => {
            if (results[i].status === 'fulfilled') map[r.id] = results[i].value
          })
          setResultsMap(prev => ({ ...prev, ...map }))
          setLoadingPast(false)
        })
      })
      .catch(() => { setLoading(false); setLoadingPast(false) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function toggleRound(id) {
    const opening = !expanded[id]
    setExpanded(prev => ({ ...prev, [id]: opening }))
    if (opening) loadResults(id, resultsMap)
  }

  const current = rounds.find(r => r.isCurrent) ?? rounds[0]
  const past = rounds.filter(r => r !== current && (resultsMap[r.id]?.ilRiders?.length ?? -1) > 0)
  const fmtDate = str => new Date(str).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  if (loading) return <div style={{ padding: '64px 20px', textAlign: 'center', color: MUTED }}>Loading OLC…</div>

  return (
    <div style={{ padding: '16px 14px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

      {current && (
        <div style={{ background: CARD, borderRadius: 16, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {current.mapUrl && <img src={current.mapUrl} alt={current.name} style={{ width: '100%', display: 'block' }} />}
          <div style={{ padding: '14px 16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>{current.name}</div>
              {current.isCurrent && (
                <span style={{ background: 'rgba(0,255,153,0.15)', color: GREEN, border: `1px solid ${GREEN}40`, borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 700 }}>LIVE</span>
              )}
            </div>
            <div style={{ fontSize: 12, color: MUTED, marginBottom: 16 }}>
              {fmtDate(current.startDate)} – {fmtDate(current.endDate)}
            </div>
            <OlcRiderList results={resultsMap[current.id]} loading={!!loadingResults[current.id]} lang={lang} {...listProps} />
          </div>
        </div>
      )}

      {(loadingPast || past.length > 0) && (
        <div>
          <div style={{ fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }}>
            {lang === 'ru' ? 'Прошлые раунды' : 'Past rounds'}
            {loadingPast && <span style={{ marginLeft: 8, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>loading…</span>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(showAllPast ? past : past.slice(0, 5)).map(round => {
              const isOpen = !!expanded[round.id]
              const res = resultsMap[round.id]
              return (
                <div key={round.id} style={{ background: CARD, borderRadius: 12, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
                  <button onClick={() => toggleRound(round.id)}
                    style={{ width: '100%', background: 'none', border: 'none', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: TEXT }}>
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{round.name}</div>
                      <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{fmtDate(round.startDate)} – {fmtDate(round.endDate)}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      {res && <span style={{ fontSize: 12, color: MUTED }}>🇮🇱 {res.ilRiders?.length ?? 0}</span>}
                      <span style={{ color: MUTED, fontSize: 13 }}>{isOpen ? '▲' : '▼'}</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div style={{ borderTop: `1px solid ${BORDER}` }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {round.mapUrl && <img src={round.mapUrl} alt={round.name} style={{ width: '100%', display: 'block' }} />}
                      <div style={{ padding: '12px 14px 16px' }}>
                        <OlcRiderList results={res} loading={!!loadingResults[round.id]} lang={lang} {...listProps} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            {past.length > 5 && (
              <button onClick={() => setShowAllPast(v => !v)} style={{
                background: 'none', border: `1px solid ${BORDER}`, borderRadius: 10,
                padding: '10px 14px', color: MUTED, fontSize: 13, cursor: 'pointer', width: '100%',
              }}>
                {showAllPast
                  ? (lang === 'ru' ? '▲ Свернуть' : '▲ Show less')
                  : (lang === 'ru' ? `▼ Показать все (${past.length - 5} ещё)` : `▼ Show all (${past.length - 5} more)`)}
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center', fontSize: 11, color: MUTED }}>
        Data from{' '}
        <a href="https://mgym.fun/online/Competitions.php" target="_blank" rel="noopener noreferrer" style={{ color: MUTED }}>mgym.fun</a>
        {' · '}updated hourly
      </div>

      {overlays}
    </div>
  )
}

function FooterLink({ href, label, accent }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, background: accent ? 'rgba(0,255,153,0.08)' : CARD, border: `1px solid ${accent ? GREEN + '50' : BORDER}`, color: accent ? GREEN : TEXT, fontSize: 13, fontWeight: 500, textDecoration: 'none' }}>
      {label}
    </a>
  )
}

