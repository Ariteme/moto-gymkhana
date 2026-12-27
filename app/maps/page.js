'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLang, LangSwitcher } from '@/lib/LangContext'
import UserMenu from '@/app/components/UserMenu'
import PlanImage, { OLC_CROP } from '@/app/components/PlanImage'
import { CompareBtn, YtPlayBtn, useRunVideos, ytId } from '@/app/components/RunVideos'
import { olcTitle } from '@/lib/olc'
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

function fmtDate(str) {
  return new Date(str).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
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
  const { listProps, overlays } = useRunVideos(lang)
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
                {olcRound && <OlcCard round={olcRound} results={olcResults} lang={lang} videos={listProps} />}
                {wp && <WestPistardsCard data={wp} lang={lang} videos={listProps} />}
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

    {overlays}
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

const statLabel = { fontSize: 10, color: MUTED, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }

function ChallengeRiders({ title, round, lang, videos }) {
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
          <div key={`${r.rank}-${r.name}`} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 0', borderTop: i ? `1px solid ${BORDER}` : 'none' }}>
            <div style={{ width: 30, flexShrink: 0, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>{r.rank}</div>
              <div style={{ fontSize: 10, color: MUTED }}>/{totalRiders}</div>
            </div>
            <div style={{ flex: '1 0 96px', minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.25 }}>{r.name}</div>
              <div style={{ fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.bike}</div>
            </div>
            {videoId && <YtPlayBtn onClick={() => videos.onPlay(videoId)} />}
            {videoId && <CompareBtn active={videos.compareVideos.some(v => v.id === videoId)} onClick={() => videos.onCompare(videoId, r.name, r.finalTimeStr)} />}
            {/* On phones the class moves above the time */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 10px', alignItems: 'center', justifyContent: 'flex-end' }}>
              {cls && (
                <span title={`${r.pct.toFixed(1)}%`} style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}`, borderRadius: 6, width: 32, boxSizing: 'border-box', textAlign: 'center', padding: '2px 0', fontSize: 11, fontWeight: 700 }}>{cls}</span>
              )}
              <span style={{ width: 66, textAlign: 'right', fontWeight: 800, fontSize: 15, color: GOLD, fontVariantNumeric: 'tabular-nums' }}>{r.finalTimeStr}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// One look for every online challenge. `end` is the last day, as "2026-12-31 23:59".
function ChallengeCard({ title, live, poster, crop, results, end, viewHref, tableUrl, joinUrl, footnote, lang, children }) {
  const ru = lang === 'ru'
  const button = {
    display: 'inline-flex', alignItems: 'center', padding: '8px 16px', borderRadius: 8,
    border: `1px solid ${BORDER}`, color: TEXT, fontSize: 13, fontWeight: 600, textDecoration: 'none',
  }
  const stats = [
    results?.leaderTimeStr && [ru ? 'Лучшее время' : 'Leader', results.leaderTimeStr, GOLD],
    results?.totalRiders > 0 && [ru ? 'Участников' : 'Riders', results.totalRiders],
    end && [
      live ? (ru ? 'Открыт до' : 'Open until') : (ru ? 'Завершён' : 'Ended'),
      new Date(end.replace(' ', 'T')).toLocaleDateString(ru ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short' }),
    ],
  ].filter(Boolean)
  return (
    <div style={{ background: CARD, borderRadius: 16, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
      {poster && <PlanImage src={poster} crop={crop} alt={title} title={ru ? 'Открыть афишу целиком' : 'Open the full poster'} />}
      <div style={{ padding: '14px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, flex: 1 }}>{title}</div>
          {live && (
            <span style={{ background: 'rgba(0,255,153,0.15)', color: GREEN, border: `1px solid ${GREEN}40`, borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>LIVE</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '12px clamp(14px, 4vw, 24px)', marginBottom: 14, flexWrap: 'wrap' }}>
          {stats.map(([label, value, color]) => (
            <div key={label}>
              <div style={statLabel}>{label}</div>
              <div style={{ color, fontWeight: color ? 800 : 700, fontSize: 22, lineHeight: 1 }}>{value}</div>
            </div>
          ))}
        </div>

        {children}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href={viewHref} style={{ ...button, background: 'rgba(0,255,153,0.08)', border: `1px solid ${GREEN}50`, color: GREEN }}>
            {ru ? 'Израильтяне →' : 'Israeli riders →'}
          </Link>
          <a href={tableUrl} target="_blank" rel="noopener noreferrer" style={button}>{ru ? 'Полная таблица ↗' : 'Full standings ↗'}</a>
          {live && (
            <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={button}>{ru ? 'Участвовать ↗' : 'Take part ↗'}</a>
          )}
        </div>
        {footnote && <div style={{ fontSize: 11, color: MUTED, marginTop: 10 }}>{footnote}</div>}
      </div>
    </div>
  )
}

function OlcCard({ round, results, lang, videos }) {
  const ru = lang === 'ru'
  return (
    <ChallengeCard title={olcTitle(round)} live={round.isCurrent} poster={round.mapUrl} crop={OLC_CROP}
      results={results} end={round.endDate} lang={lang}
      viewHref="/?map=__OLC__" tableUrl={round.url} joinUrl="https://mgym.fun/online/">
      {results?.ilRiders ? (
        <ChallengeRiders title={ru ? 'Израильские гонщики' : 'Israeli riders'} round={results} lang={lang} videos={videos} />
      ) : (
        <div style={{ color: MUTED, fontSize: 13, marginBottom: 14 }}>
          {results ? (ru ? 'Не удалось загрузить результаты' : 'Could not load results') : (ru ? 'Загрузка…' : 'Loading…')}
        </div>
      )}
    </ChallengeCard>
  )
}

function WestPistardsCard({ data, lang, videos }) {
  const { current, permanent, stale, fetchedAt } = data
  const ru = lang === 'ru'
  return (
    <ChallengeCard title={`West Pistards ${roundTitle(current.name)}`} live={current.isOpen} poster={current.planUrl}
      results={current} end={current.deadline} lang={lang}
      viewHref="/?map=__WP__" tableUrl={current.url} joinUrl={new URL('/register', current.url).href}
      footnote={stale && `${ru ? 'Сайт организатора недоступен, данные от' : 'Organiser’s site is unavailable, data from'} ${fmtDate(fetchedAt)}`}>
      <ChallengeRiders title={ru ? 'Израильские гонщики' : 'Israeli riders'} round={current} lang={lang} videos={videos} />
      {permanent && (
        <ChallengeRiders title={ru ? 'Постоянный зачёт GP8' : 'GP8, always open'} round={permanent} lang={lang} videos={videos} />
      )}
    </ChallengeCard>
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
