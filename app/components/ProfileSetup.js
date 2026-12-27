'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'
import { BikeInput, FieldLabel, Notice, inputStyle, primaryButton, quietButton, BORDER, MUTED, TEXT } from './ui'

const clean = s => s.trim().replace(/\s+/g, ' ')

// First visit after signing in: take a new name, or claim an existing rider
export default function ProfileSetup() {
  const { profile, refreshProfile } = useAuth()
  const { lang } = useLang()
  const T = i18n[lang]
  const [riders, setRiders] = useState([])
  const [name, setName] = useState('')
  const [bike, setBike] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('riders').select('id, name').order('name').then(({ data }) => setRiders(data || []))
  }, [])

  const run = async (request) => {
    setSaving(true)
    setError(null)
    const { error: failed } = await request
    if (failed) {
      const known = ['invalid_name', 'rider_taken'].find(code => failed.message.includes(code))
      setError(failed.code === '23505' ? T.name_taken : known ? T[known] : `${T.save_failed} ${failed.message}`)
    }
    // Also on failure: another tab may have finished the setup already
    await refreshProfile()
    setSaving(false)
  }

  const create = (e) => {
    e.preventDefault()
    run(supabase.rpc('create_rider_profile', { rider_name: name, rider_bike: bike }))
  }

  const typed = clean(name).toLowerCase()
  const similar = typed.length < 2 ? [] : riders.filter(r => {
    const existing = r.name.toLowerCase()
    return existing.includes(typed) || typed.includes(existing) || existing.split(' ')[0] === typed.split(' ')[0]
  })

  return (
    <form onSubmit={create}>
      {profile?.claim && (
        <Notice>
          {T.claim_pending.replace('{name}', profile.claim.name)}
        </Notice>
      )}
      <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>{profile?.claim ? T.setup_other : T.setup_title}</h2>
      <p style={{ margin: '0 0 22px', fontSize: 14, color: MUTED, lineHeight: 1.5 }}>{T.setup_hint}</p>

      <div style={{ marginBottom: 20 }}>
        <FieldLabel>{T.site_name}</FieldLabel>
        <input value={name} onChange={e => setName(e.target.value)} maxLength={40} required autoComplete="name" style={inputStyle} />
        {similar.length > 0 && (
          <div style={{ marginTop: 10, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 13, color: MUTED, marginBottom: 4 }}>{T.already_listed}</div>
            {similar.map(r => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}>
                <span style={{ flex: 1, color: TEXT }}>{r.name}</span>
                <button type="button" disabled={saving} onClick={() => run(supabase.rpc('claim_rider', { target: r.id }))} style={{ ...quietButton, color: TEXT }}>
                  {T.this_is_me}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 24 }}>
        <FieldLabel extra={T.optional}>{T.bike_model}</FieldLabel>
        <BikeInput value={bike} onChange={setBike} />
      </div>

      {error && <Notice>{error}</Notice>}
      <button type="submit" disabled={saving} style={{ ...primaryButton, opacity: saving ? 0.6 : 1 }}>{T.save_profile}</button>
    </form>
  )
}
