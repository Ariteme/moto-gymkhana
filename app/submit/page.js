'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'
import { parseLapTime } from '@/lib/lapTime.mjs'
import { BASE_FIGURES, isBaseFigure } from '@/lib/gymkhana'
import { isYoutubeUrl } from '@/lib/youtube.mjs'
import AccountGate from '@/app/components/AccountGate'
import {
  PageShell, FieldLabel, DropList, DropItem, BikeInput, Notice,
  inputStyle, primaryButton, BORDER, CARD, GREEN, MUTED,
} from '@/app/components/ui'

export default function Submit() {
  const { lang } = useLang()
  const T = i18n[lang]
  return (
    <PageShell title={T.submit_title}>
      <AccountGate signInText={T.sign_in_to_submit}>
        {rider => <RunForm key={rider.id} rider={rider} />}
      </AccountGate>
    </PageShell>
  )
}

function RunForm({ rider }) {
  const { lang } = useLang()
  const T = i18n[lang]
  const [bike, setBike] = useState(rider.bike || '')
  // The form is rendered only after sign-in, in the browser
  const [map, setMap] = useState(() => new URLSearchParams(window.location.search).get('map') || '')
  const [time, setTime] = useState('')
  const [youtube, setYoutube] = useState('')
  const [maps, setMaps] = useState([])
  const [showMaps, setShowMaps] = useState(false)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    // Online challenge runs are submitted on the organisers' own sites
    supabase.from('maps').select('name, image_url').order('name')
      .then(({ data }) => {
        const all = (data || []).filter(m => !/\bOLC/i.test(m.name))
        setMaps([
          ...BASE_FIGURES.map(f => all.find(m => m.name === f.name)).filter(Boolean),
          ...all.filter(m => !isBaseFigure(m.name)),
        ])
      })
  }, [])

  const query = map.trim().toLowerCase()
  const selected = maps.find(m => m.name.toLowerCase() === query)
  const shownMaps = selected ? maps : maps.filter(m => m.name.toLowerCase().includes(query))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSent(false)
    const lapTime = parseLapTime(time)
    const video = youtube.trim()
    const problem = !bike.trim() ? T.bike_required
      : !selected ? T.map_required
      : lapTime === null ? T.lap_time_invalid
      : video && !isYoutubeUrl(video) ? T.youtube_invalid
      : null
    setError(problem)
    if (problem) return

    setSending(true)
    const { error: failed } = await supabase.from('results').insert([{
      rider_id: rider.id,
      map_name: selected.name,
      lap_time: lapTime,
      bike: bike.trim(),
      youtube_url: video || null,
      approved: false,
    }])
    setSending(false)
    if (failed) {
      setError(failed.code === '23505' ? T.duplicate_run : `${T.save_failed} ${failed.message}`)
      return
    }
    setSent(true)
    setMap(''); setTime(''); setYoutube('')
  }

  return (
    <form onSubmit={handleSubmit}>
      {sent && (
        <Notice color={GREEN}>
          {T.submit_success} <Link href="/profile" style={{ color: GREEN, textDecoration: 'underline' }}>{T.my_runs}</Link>
        </Notice>
      )}

      <div style={{ marginBottom: 20 }}>
        <FieldLabel>{T.rider}</FieldLabel>
        <div style={{ fontSize: 18, fontWeight: 700 }}>{rider.name}</div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <FieldLabel>{T.bike_model}</FieldLabel>
        <BikeInput value={bike} onChange={setBike} />
      </div>

      <div style={{ marginBottom: selected?.image_url ? 12 : 20 }}>
        <FieldLabel>{T.map_track}</FieldLabel>
        <div style={{ position: 'relative' }}>
          <input
            placeholder={T.map_placeholder}
            value={map}
            onFocus={() => setShowMaps(true)}
            onBlur={() => setTimeout(() => setShowMaps(false), 200)}
            onChange={e => { setMap(e.target.value); setShowMaps(true) }}
            style={inputStyle}
            required
          />
          {showMaps && shownMaps.length > 0 && (
            <DropList>
              {shownMaps.map(m => (
                <DropItem key={m.name} onClick={() => { setMap(m.name); setShowMaps(false) }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {m.image_url && (
                      <div style={{ width: 44, height: 33, borderRadius: 5, overflow: 'hidden', flexShrink: 0, background: CARD }}>
                        <Image src={m.image_url} alt="" width={88} height={66} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </div>
                    )}
                    <span style={{ flex: 1 }}>{m.name}</span>
                    {isBaseFigure(m.name) && <span style={{ fontSize: 11, color: MUTED }}>{T.base_figure}</span>}
                  </div>
                </DropItem>
              ))}
            </DropList>
          )}
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: MUTED, lineHeight: 1.5 }}>
          {T.online_challenges_hint} <Link href="/maps" style={{ color: MUTED, textDecoration: 'underline' }}>{T.maps}</Link>
        </div>
      </div>

      {selected?.image_url && (
        <div style={{ marginBottom: 20, borderRadius: 12, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
          <Image
            src={selected.image_url} alt={`${selected.name}: ${T.course_layout}`} width={800} height={600}
            style={{ width: '100%', height: 'auto', display: 'block' }} sizes="(max-width: 600px) 100vw, 480px"
          />
        </div>
      )}

      <div style={{ marginBottom: 20 }}>
        <FieldLabel>{T.lap_time}</FieldLabel>
        <input placeholder={T.lap_time_placeholder} value={time} onChange={e => setTime(e.target.value)} style={inputStyle} required />
      </div>

      <div style={{ marginBottom: 28 }}>
        <FieldLabel extra={T.optional}>{T.youtube_url}</FieldLabel>
        <input
          placeholder="https://youtube.com/watch?v=..." value={youtube} onChange={e => setYoutube(e.target.value)}
          type="url" inputMode="url" maxLength={300} style={inputStyle}
        />
      </div>

      {error && <Notice>{error}</Notice>}
      <button type="submit" disabled={sending} style={{ ...primaryButton, opacity: sending ? 0.6 : 1 }}>{T.submit_btn}</button>
    </form>
  )
}
