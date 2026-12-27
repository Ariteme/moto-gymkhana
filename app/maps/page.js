'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLang, LangSwitcher } from '@/lib/LangContext'
import UserMenu from '@/app/components/UserMenu'
import PlanImage from '@/app/components/PlanImage'
import { roundTitle } from '@/lib/westpistards.mjs'
import { i18n } from '@/lib/i18n'
import { BASE_FIGURES, isBaseFigure, calcClass, CLASS_COLORS } from '@/lib/gymkhana'

const BG = '#07090f'
const SURFACE = '#0c1118'
const CARD = '#101821'
const BORDER = '#1a2840'
const GREEN = '#00ff99'
const BLUE = '#1a5cff'
const TEXT = '#dce8f4'
const MUTED = '#7a90a8'
const GOLD = '#ffc947'

const CLS_THRESHOLDS = [
  [105, 'A'], [110, 'C1'], [115, 'C2'], [120, 'C3'],
  [130, 'D1'], [140, 'D2'], [150, 'D3'], [160, 'D4'],
]

function ytId(url) {
  if (!url) return null
  if (url.includes('watch?v=')) return url.split('v=')[1].split('&')[0]
  if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0]
  if (url.includes('/shorts/')) return url.split('/shorts/')[1].split('?')[0]
  return null
}

function YtPlayBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'inline-flex', lineHeight: 1 }}>
      <svg width="30" height="21" viewBox="0 0 34 24" xmlns="http://www.w3.org/2000/svg" style={{ opacity: 0.6 }}>
        <rect width="34" height="24" rx="6" fill="#FF0000" />
        <path d="M14 8L23 12L14 16V8Z" fill="white" />
      </svg>
    </button>
  )
}

function fmtDate(str) {
  return new Date(str).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function daysStatus(endStr) {
  const left = Math.ceil((new Date(endStr) - Date.now()) / 86400000)
  return left > 0 ? `${left}d left` : 'ended'
}

function fmtSec(s) {
  const m = Math.floor(s / 60)
  const rem = (s - m * 60).toFixed(2)
  return `${String(m).padStart(2, '0')}:${rem.padStart(5, '0')}`
}

export default function MapsPage() {
  const { lang } = useLang()
  const T = i18n[lang]
  const [maps, setMaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [olcRound, setOlcRound] = useState(null)
  const [olcResults, setOlcResults] = useState(null)
  const [wp, setWp] = useState(null)
  const [modalVideo, setModalVideo] = useState(null)
  const [figures, setFigures] = useState({ maps: BASE_FIGURES })
  const [figureStats, setFigureStats] = useState({})
  const [images, setImages] = useState({})

  useEffect(() => {
    fetch('/api/olc?action=rounds')
      .then(r => r.json())
      .then(({ rounds = [] }) => {
        const current = rounds.find(r => r.isCurrent) ?? rounds[0]
        if (!current) return
        setOlcRound(current)
        return fetch(`/api/olc?action=results&id=${current.id}`).then(r => r.json())
      })
      .then(data => { if (data) setOlcResults(data) })
      .catch(() => {})

    fetch('/api/westpistards')
      .then(r => r.json())
      .then(data => { if (data.current) setWp(data) })
      .catch(() => {})

    fetch('/api/gymkhana-maps')
      .then(r => r.json())
      .then(data => { if (data.maps) setFigures(data) })
      .catch(() => {})

    Promise.all([
      supabase.from('maps').select('name, image_url').order('name'),
      supabase.from('results').select('map_name, lap_time, riders(name)').eq('approved', true),
    ]).then(([mapsRes, runsRes]) => {
      const dbMaps = (mapsRes.data || []).filter(m => !/^Gymfun OLC/i.test(m.name))
      const runs = (runsRes.data || []).filter(r => !/^Gymfun OLC/i.test(r.map_name))

      const stats = {}
      for (const r of runs) {
        const name = r.map_name
        if (!stats[name]) stats[name] = { totalRuns: 0, riders: new Set(), bestTime: Infinity, bestRider: null }
        const s = stats[name]
        s.totalRuns++
        if (r.riders?.name) s.riders.add(r.riders.name)
        const t = Number(r.lap_time)
        if (t < s.bestTime) { s.bestTime = t; s.bestRider = r.riders?.name }
      }
      setFigureStats(stats)
      setImages(Object.fromEntries(dbMaps.map(m => [m.name, m.image_url])))

      setMaps(
        dbMaps
          .filter(m => !isBaseFigure(m.name))
          .map(m => ({
            name: m.name,
            image_url: m.image_url,
            totalRuns: stats[m.name]?.totalRuns ?? 0,
            uniqueRiders: stats[m.name]?.riders.size ?? 0,
            bestTime: stats[m.name]?.bestTime < Infinity ? stats[m.name].bestTime : null,
            bestRider: stats[m.name]?.bestRider ?? null,
          }))
      )
      setLoading(false)
    })
  }, [])

  return (
    <>
    <div style={{ background: '#030508', minHeight: '100vh', fontFamily: 'var(--font-geist-sans, Arial, sans-serif)' }}>
      <div style={{ maxWidth: 700, margin: '0 auto', background: BG, minHeight: '100vh', color: TEXT, boxShadow: '0 0 80px rgba(0,0,0,0.7)' }}>

        {/* HEADER */}
        <div style={{ background: `linear-gradient(180deg, #0a1020 0%, ${SURFACE} 100%)`, borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ height: 4, background: `linear-gradient(90deg, ${BLUE}, ${GREEN}, ${BLUE})` }} />
          <div style={{ padding: '16px 16px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link href="/" style={{ color: MUTED, fontSize: 13, textDecoration: 'none', flexShrink: 0 }}>
              {T.back}
            </Link>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ color: BLUE, fontSize: 10, letterSpacing: 4, textTransform: 'uppercase', fontWeight: 700, marginBottom: 3 }}>
                {T.israel}
              </div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: TEXT, letterSpacing: -0.5 }}>
                🗺 {lang === 'ru' ? 'Карты трасс' : 'Course Maps'}
              </h1>
            </div>
            <UserMenu />
            <LangSwitcher />
          </div>
        </div>

        {/* MAPS */}
        <div style={{ padding: '16px 14px 40px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
            <Section title={T.base_figures} hint={T.base_figures_hint}>
              {figures.maps.map(m => (
                <GymkhanaClassMapCard key={m.name} map={{ ...m, imageUrl: images[m.name] || m.imageUrl }} localStats={figureStats[m.name]} lang={lang} />
              ))}
              {figures.stale && (
                <div style={{ fontSize: 12, color: MUTED }}>{T.records_as_of} {fmtDate(figures.fetchedAt)}</div>
              )}
            </Section>

            {(olcRound || wp) && (
              <Section title={T.online_challenges}>
                {olcRound && <OlcCard round={olcRound} results={olcResults} lang={lang} onVideoClick={setModalVideo} />}
                {wp && <WestPistardsCard data={wp} lang={lang} onVideoClick={setModalVideo} />}
              </Section>
            )}

            {loading ? (
              <div style={{ textAlign: 'center', padding: 20, color: MUTED }}>{T.loading}</div>
            ) : maps.length > 0 && (
              <Section title={T.local_tracks}>
                {maps.map(map => <MapCard key={map.name} map={map} lang={lang} />)}
              </Section>
            )}
          </div>
        </div>
      </div>
    </div>

    {modalVideo && (
      <div onClick={() => setModalVideo(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
        <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 900, aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden' }}>
          <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${modalVideo}?autoplay=1`} allow="autoplay; encrypted-media; fullscreen" allowFullScreen style={{ border: 'none', display: 'block' }} />
        </div>
      </div>
    )}
    </>
  )
}

function Section({ title, hint, children }) {
  return (
    <section>
      <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 800, color: TEXT }}>{title}</h2>
      {hint && <p style={{ margin: '-6px 0 14px', fontSize: 13, lineHeight: 1.5, color: MUTED }}>{hint}</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>
    </section>
  )
}

function SubmitLink({ map, lang }) {
  return (
    <Link href={`/submit?map=${encodeURIComponent(map)}`} style={{
      display: 'inline-flex', padding: '8px 16px', borderRadius: 8, border: `1px solid ${BORDER}`,
      color: TEXT, fontSize: 13, fontWeight: 600, textDecoration: 'none',
    }}>
      {i18n[lang].submit_run}
    </Link>
  )
}

function GymkhanaClassMapCard({ map, localStats, lang }) {
  const hasLocal = localStats && localStats.bestTime < Infinity
  const localClass = hasLocal && map.worldRecord ? calcClass(localStats.bestTime, map.worldRecord) : null
  const localColors = localClass ? CLASS_COLORS[localClass] : null
  const trackUrl = `https://gymkhana-cup.ru/competitions/figure?id=${map.id}`

  return (
    <div style={{ background: CARD, borderRadius: 16, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {map.imageUrl && <img src={map.imageUrl} alt={`${map.name} layout`} style={{ width: '100%', display: 'block' }} />}
      <div style={{ padding: '14px 16px 16px' }}>

        {/* Title + external link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>🏆 {map.name}</div>
          <a
            href={trackUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 11, color: MUTED, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}
          >
            gymkhana-cup.ru ↗
          </a>
        </div>

        {/* WR + global count */}
        <div style={{ display: 'flex', gap: 20, marginBottom: 14, flexWrap: 'wrap' }}>
          {map.worldRecordStr && (
            <div>
              <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }}>
                🌍 {lang === 'ru' ? 'Мировой рекорд' : 'World record'}
              </div>
              <div style={{ color: GOLD, fontWeight: 800, fontSize: 22, lineHeight: 1 }}>{map.worldRecordStr}</div>
            </div>
          )}
        </div>

        {/* Class thresholds */}
        {map.worldRecord && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>
              {lang === 'ru' ? 'Нормативы классов' : 'Class thresholds'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
              {CLS_THRESHOLDS.map(([pct, label]) => {
                const c = CLASS_COLORS[label]
                const maxTime = map.worldRecord * pct / 100
                return (
                  <div key={label} style={{
                    background: c.bg, border: `1px solid ${c.border}`,
                    borderRadius: 8, padding: '5px 7px',
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: c.text, letterSpacing: 1 }}>{label}</div>
                    <div style={{ fontSize: 11, color: TEXT, fontVariantNumeric: 'tabular-nums' }}>≤{fmtSec(maxTime)}</div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Local best */}
        {hasLocal && (
          <div style={{ marginBottom: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6 }}>
              🇮🇱 {lang === 'ru' ? 'Лучший локальный результат' : 'Best local result'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ flex: 1, fontSize: 13, color: TEXT }}>{localStats.bestRider}</span>
              <span style={{ fontWeight: 800, fontSize: 15, color: GOLD }}>{fmtSec(localStats.bestTime)}</span>
              {localClass && localColors && (
                <span style={{
                  background: localColors.bg, color: localColors.text, border: `1px solid ${localColors.border}`,
                  borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 700,
                }}>
                  {localClass}
                </span>
              )}
            </div>
            {localStats.riders?.size > 0 && (
              <div style={{ fontSize: 11, color: MUTED, marginTop: 5 }}>
                {localStats.riders.size} {lang === 'ru' ? 'гонщиков' : 'riders'} · {localStats.totalRuns} {lang === 'ru' ? 'заездов' : 'runs'}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link
            href={`/?map=${encodeURIComponent(map.name)}`}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 8,
              background: 'rgba(0,255,153,0.08)', border: `1px solid ${GREEN}50`,
              color: GREEN, fontSize: 13, fontWeight: 600, textDecoration: 'none',
            }}
          >
            {lang === 'ru' ? 'Таблица лидеров →' : 'View leaderboard →'}
          </Link>
          <SubmitLink map={map.name} lang={lang} />
        </div>
      </div>
    </div>
  )
}

function OlcCard({ round, results, lang, onVideoClick }) {
  const il = results?.ilRiders ?? []
  const total = results?.totalRiders ?? 0
  return (
    <div style={{ background: CARD, borderRadius: 16, overflow: 'hidden', border: `2px solid ${BLUE}30` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {round.mapUrl && <img src={round.mapUrl} alt={round.name} style={{ width: '100%', display: 'block' }} />}
      <div style={{ padding: '14px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>🌍 {round.name}</div>
          {round.isCurrent && (
            <span style={{ background: 'rgba(0,255,153,0.15)', color: GREEN, border: `1px solid ${GREEN}40`, borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>
              LIVE
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: MUTED, marginBottom: 14 }}>
          {fmtDate(round.startDate)} – {fmtDate(round.endDate)} · {daysStatus(round.endDate)}
        </div>

        {results === null ? (
          <div style={{ color: MUTED, fontSize: 13, marginBottom: 14 }}>{lang === 'ru' ? 'Загрузка…' : 'Loading…'}</div>
        ) : results.error ? (
          <div style={{ color: MUTED, fontSize: 13, marginBottom: 14 }}>{lang === 'ru' ? 'Не удалось загрузить результаты' : 'Could not load results'}</div>
        ) : il.length === 0 ? (
          <div style={{ color: MUTED, fontSize: 13, marginBottom: 14 }}>
            {lang === 'ru' ? 'Израильских гонщиков пока нет' : 'No Israeli riders yet'}
          </div>
        ) : (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>
              🇮🇱 {il.length} {lang === 'ru' ? 'израильских из' : 'Israeli of'} {total} {lang === 'ru' ? 'глобально' : 'globally'}
            </div>
            {il.slice(0, 3).map(r => (
              <div key={r.olcRiderId} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                <span style={{ fontSize: 11, color: MUTED, width: 44, flexShrink: 0 }}>#{r.rank}/{total}</span>
                <span style={{ flex: 1, fontSize: 13, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                {r.youtubeUrl && (
                  <YtPlayBtn onClick={() => { const id = ytId(r.youtubeUrl); if (id) onVideoClick(id) }} />
                )}
                <span style={{ color: GOLD, fontWeight: 700, fontSize: 13, flexShrink: 0 }}>{r.finalTimeStr}</span>
              </div>
            ))}
            {il.length > 3 && (
              <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>+{il.length - 3} more…</div>
            )}
          </div>
        )}

        <Link href="/?map=__OLC__" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '8px 16px', borderRadius: 8,
          background: 'rgba(26,92,255,0.08)', border: `1px solid ${BLUE}50`,
          color: BLUE, fontSize: 13, fontWeight: 600, textDecoration: 'none',
        }}>
          {lang === 'ru' ? 'Все результаты OLC →' : 'Full OLC standings →'}
        </Link>
      </div>
    </div>
  )
}

const statLabel = { fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }

function WpRiders({ title, round, lang, onVideoClick }) {
  const { ilRiders, totalRiders } = round
  const ru = lang === 'ru'
  return (
    <div style={{ marginBottom: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ ...statLabel, marginBottom: 8 }}>
        {title}{round.worldRecordStr && ` · ${ru ? 'рекорд' : 'world record'} ${round.worldRecordStr}`}
      </div>
      {ilRiders.length === 0 && (
        <div style={{ color: MUTED, fontSize: 13 }}>{ru ? 'Израильских гонщиков пока нет' : 'No Israeli riders yet'}</div>
      )}
      {ilRiders.map((r, i) => {
        const videoId = ytId(r.youtubeUrl)
        const cls = r.pct ? calcClass(r.pct, 100) : null
        const c = CLASS_COLORS[cls]
        return (
          <div key={`${r.rank}-${r.name}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderTop: i ? `1px solid ${BORDER}` : 'none' }}>
            <div style={{ width: 30, flexShrink: 0, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>{r.rank}</div>
              <div style={{ fontSize: 10, color: MUTED }}>/{totalRiders}</div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.25 }}>{r.name}</div>
              <div style={{ fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.bike}</div>
            </div>
            {videoId && <YtPlayBtn onClick={() => onVideoClick(videoId)} />}
            {cls && (
              <span title={`${r.pct.toFixed(1)}%`} style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}`, borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 700 }}>{cls}</span>
            )}
            <span style={{ width: 66, textAlign: 'right', fontWeight: 800, fontSize: 15, color: GOLD, fontVariantNumeric: 'tabular-nums' }}>{r.finalTimeStr}</span>
          </div>
        )
      })}
    </div>
  )
}

function WestPistardsCard({ data, lang, onVideoClick }) {
  const { current, permanent, stale, fetchedAt } = data
  const ru = lang === 'ru'
  const deadline = current.deadline?.replace(' ', 'T')
  const button = {
    display: 'inline-flex', alignItems: 'center', padding: '8px 16px', borderRadius: 8,
    border: `1px solid ${BORDER}`, color: TEXT, fontSize: 13, fontWeight: 600, textDecoration: 'none',
  }
  return (
    <div style={{ background: CARD, borderRadius: 16, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
      <PlanImage src={current.planUrl} alt={`West Pistards ${roundTitle(current.name)}`} title={ru ? 'Открыть афишу целиком' : 'Open the full poster'} />
      <div style={{ padding: '14px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>West Pistards {roundTitle(current.name)}</div>
          {current.isOpen && (
            <span style={{ background: 'rgba(0,255,153,0.15)', color: GREEN, border: `1px solid ${GREEN}40`, borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>LIVE</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px 24px', marginBottom: 14, flexWrap: 'wrap' }}>
          {current.leaderTimeStr && (
            <div>
              <div style={statLabel}>{ru ? 'Лучшее время' : 'Leader'}</div>
              <div style={{ color: GOLD, fontWeight: 800, fontSize: 22, lineHeight: 1 }}>{current.leaderTimeStr}</div>
            </div>
          )}
          <div>
            <div style={statLabel}>{ru ? 'Участников' : 'Riders'}</div>
            <div style={{ fontWeight: 700, fontSize: 22, lineHeight: 1 }}>{current.totalRiders}</div>
          </div>
          {deadline && (
            <div>
              <div style={statLabel}>{ru ? 'Приём заездов до' : 'Open until'}</div>
              <div style={{ fontWeight: 700, fontSize: 22, lineHeight: 1 }}>
                {new Date(deadline).toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short' })}
              </div>
            </div>
          )}
        </div>

        <WpRiders title={ru ? 'Израильские гонщики' : 'Israeli riders'} round={current} lang={lang} onVideoClick={onVideoClick} />
        {permanent && (
          <WpRiders title={ru ? 'Постоянный зачёт GP8' : 'GP8, always open'} round={permanent} lang={lang} onVideoClick={onVideoClick} />
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/?map=__WP__" style={{ ...button, background: 'rgba(0,255,153,0.08)', border: `1px solid ${GREEN}50`, color: GREEN }}>
            {ru ? 'Израильтяне →' : 'Israeli riders →'}
          </Link>
          <a href={current.url} target="_blank" rel="noopener noreferrer" style={button}>{ru ? 'Полная таблица ↗' : 'Full standings ↗'}</a>
          {current.isOpen && (
            <a href={new URL('/register', current.url).href} target="_blank" rel="noopener noreferrer" style={button}>{ru ? 'Участвовать ↗' : 'Take part ↗'}</a>
          )}
        </div>
        {stale && (
          <div style={{ fontSize: 11, color: MUTED, marginTop: 10 }}>
            {ru ? 'Сайт организатора недоступен, данные от' : 'Organiser’s site is unavailable, data from'} {fmtDate(fetchedAt)}
          </div>
        )}
      </div>
    </div>
  )
}

function MapCard({ map, lang }) {
  return (
    <div style={{ background: CARD, borderRadius: 16, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
      {map.image_url && (
        <Image
          src={map.image_url}
          alt={`${map.name} course layout`}
          width={800}
          height={500}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          sizes="(max-width: 700px) calc(100vw - 28px), 658px"
        />
      )}
      <div style={{ padding: '14px 16px 16px' }}>
        <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, marginBottom: 12 }}>🏁 {map.name}</div>

        <div style={{ display: 'flex', gap: 20, marginBottom: 14, flexWrap: 'wrap' }}>
          {map.bestTime && (
            <div>
              <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }}>
                {lang === 'ru' ? 'Лучшее время' : 'Best time'}
              </div>
              <div style={{ color: GOLD, fontWeight: 800, fontSize: 22, lineHeight: 1 }}>
                {map.bestTime.toFixed(2)}s
              </div>
              {map.bestRider && (
                <div style={{ fontSize: 12, color: MUTED, marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                  {map.bestRider}
                </div>
              )}
            </div>
          )}
          <div>
            <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }}>
              {lang === 'ru' ? 'Гонщики' : 'Riders'}
            </div>
            <div style={{ color: TEXT, fontWeight: 700, fontSize: 22, lineHeight: 1 }}>{map.uniqueRiders}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }}>
              {lang === 'ru' ? 'Заездов' : 'Total runs'}
            </div>
            <div style={{ color: TEXT, fontWeight: 700, fontSize: 22, lineHeight: 1 }}>{map.totalRuns}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link
            href={`/?map=${encodeURIComponent(map.name)}`}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 8,
              background: 'rgba(0,255,153,0.08)', border: `1px solid ${GREEN}50`,
              color: GREEN, fontSize: 13, fontWeight: 600, textDecoration: 'none',
            }}
          >
            {lang === 'ru' ? 'Таблица лидеров →' : 'View leaderboard →'}
          </Link>
          <SubmitLink map={map.name} lang={lang} />
        </div>
      </div>
    </div>
  )
}
