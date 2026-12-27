'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'
import AccountGate from '@/app/components/AccountGate'
import { PageShell, FieldLabel, BikeInput, Notice, quietButton, BORDER, CARD, GREEN, MUTED, ORANGE, RED, TEXT } from '@/app/components/ui'

export default function Profile() {
  const { lang } = useLang()
  const { user, signOut } = useAuth()
  const T = i18n[lang]
  return (
    <PageShell title={T.my_profile}>
      <AccountGate signInText={T.sign_in_to_profile}>
        {rider => <MyProfile key={rider.id} rider={rider} />}
      </AccountGate>
      {user && (
        <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 32, paddingTop: 16, fontSize: 13, color: MUTED, lineHeight: 1.6 }}>
          <div>{user.email}</div>
          <div style={{ marginBottom: 14 }}>
            {T.email_private} <Link href="/privacy" style={{ color: MUTED, textDecoration: 'underline' }}>{T.privacy_link}</Link>
          </div>
          <button onClick={signOut} style={quietButton}>{T.sign_out}</button>
        </div>
      )}
    </PageShell>
  )
}

function MyProfile({ rider }) {
  const { refreshProfile } = useAuth()
  const { lang } = useLang()
  const T = i18n[lang]
  const [bike, setBike] = useState(rider.bike || '')
  const [runs, setRuns] = useState(null)
  const [error, setError] = useState(null)

  const loadRuns = useCallback(() => supabase.from('results')
    .select('id, map_name, lap_time, bike, youtube_url, approved, rejected, reject_reason, created_at')
    .eq('rider_id', rider.id).order('created_at', { ascending: false })
    .then(({ data, error: failed }) => {
      setRuns(data || [])
      if (failed) setError(failed.message)
    }), [rider.id])

  useEffect(() => { loadRuns() }, [loadRuns])

  const saveBike = async () => {
    const { error: failed } = await supabase.from('riders').update({ bike: bike.trim() || null }).eq('id', rider.id)
    setError(failed ? `${T.save_failed} ${failed.message}` : null)
    if (!failed) refreshProfile()
  }

  const remove = async (run) => {
    if (!confirm(T.delete_run_confirm)) return
    const { error: failed } = await supabase.from('results').delete().eq('id', run.id)
    setError(failed ? `${T.save_failed} ${failed.message}` : null)
    loadRuns()
  }

  return (
    <>
      <h2 style={{ margin: '0 0 4px', fontSize: 22 }}>{rider.name}</h2>
      <Link href={`/riders/${encodeURIComponent(rider.name)}`} style={{ color: MUTED, fontSize: 13, textDecoration: 'underline' }}>{T.public_page}</Link>

      <div style={{ margin: '22px 0 28px' }}>
        <FieldLabel>{T.bike_model}</FieldLabel>
        <BikeInput value={bike} onChange={setBike} />
        {bike.trim() !== (rider.bike || '') && (
          <button onClick={saveBike} style={{ ...quietButton, color: TEXT, marginTop: 10 }}>{T.save}</button>
        )}
      </div>

      {error && <Notice>{error}</Notice>}

      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, flex: 1, fontSize: 17 }}>{T.my_runs}</h3>
        <Link href="/submit" style={{ color: GREEN, fontSize: 14, fontWeight: 700 }}>{T.submit_run}</Link>
      </div>
      {runs === null ? <div style={{ color: MUTED }}>{T.loading}</div>
        : runs.length === 0 ? <div style={{ color: MUTED }}>{T.no_results}</div>
        : runs.map(run => <RunCard key={run.id} run={run} T={T} lang={lang} onDelete={() => remove(run)} />)}
    </>
  )
}

function RunCard({ run, T, lang, onDelete }) {
  const [status, color] = run.approved ? [T.status_approved, GREEN]
    : run.rejected ? [T.status_rejected, RED]
    : [T.status_pending, ORANGE]
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14, marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ flex: 1, fontWeight: 700 }}>{run.map_name}</span>
        <span style={{ color: GREEN, fontWeight: 800, fontSize: 18 }}>{Number(run.lap_time).toFixed(2)}s</span>
      </div>
      <div style={{ fontSize: 13, color: MUTED, margin: '4px 0 8px' }}>
        {run.bike ? `${run.bike} · ` : ''}{new Date(run.created_at).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13 }}>
        <span style={{ color, fontWeight: 700, flex: 1 }}>{status}</span>
        {run.youtube_url && <a href={run.youtube_url} target="_blank" rel="noopener noreferrer" style={{ color: MUTED }}>▶ {T.video}</a>}
        {!run.approved && <button onClick={onDelete} style={{ background: 'none', border: 'none', color: RED, cursor: 'pointer', fontSize: 13, padding: '6px 0' }}>{T.delete}</button>}
      </div>
      {run.reject_reason && <div style={{ fontSize: 13, marginTop: 8 }}>{T.reason}: {run.reject_reason}</div>}
    </div>
  )
}
