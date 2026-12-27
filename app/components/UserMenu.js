'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'

const item = {
  display: 'block', width: '100%', padding: '12px 14px', background: 'none', border: 'none',
  borderTop: '1px solid #1a2840', color: '#dce8f4', fontSize: 14, textAlign: 'left',
  textDecoration: 'none', cursor: 'pointer', boxSizing: 'border-box',
}
const button = {
  height: 30, minWidth: 30, padding: 0, borderRadius: 15, border: '1px solid #1a2840',
  background: 'transparent', color: '#7a90a8', fontSize: 13, fontWeight: 700, cursor: 'pointer', flexShrink: 0,
}

// Sign-in button for guests, account menu for everyone else.
// "wide" spells out "Sign in"; elsewhere the header only has room for an icon.
export default function UserMenu({ wide = false, align = 'right' }) {
  const { user, isAdmin, profile, authLoading, signIn, signOut } = useAuth()
  const { lang } = useLang()
  const T = i18n[lang]
  const [open, setOpen] = useState(false)

  if (authLoading && !user) return <span style={{ width: 30, flexShrink: 0 }} />
  if (!user) return (
    <button onClick={signIn} title={T.sign_in} aria-label={T.sign_in} style={{ ...button, ...(wide && { padding: '0 12px' }) }}>
      {wide ? T.sign_in : '👤'}
    </button>
  )

  const name = profile?.rider?.name || user.user_metadata?.full_name || user.email
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={name} title={name}
        style={{ ...button, background: '#1a5cff', color: '#fff' }}>
        {[...name][0].toUpperCase()}
      </button>
      {open && (
        <div style={{ position: 'absolute', top: 36, [align]: 0, zIndex: 200, width: 210, background: '#141e2e', border: '1px solid #1a2840', borderRadius: 10, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.6)', textAlign: 'left' }}>
          <div style={{ padding: '12px 14px', fontSize: 13, color: '#7a90a8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
          <Link href="/profile" style={item}>{T.my_profile}</Link>
          {isAdmin && <Link href="/admin" style={item}>{T.admin}</Link>}
          <button onClick={() => { setOpen(false); signOut() }} style={item}>{T.sign_out}</button>
        </div>
      )}
    </div>
  )
}
