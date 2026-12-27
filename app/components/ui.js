'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLang, LangSwitcher } from '@/lib/LangContext'
import { useAuth } from '@/lib/AuthContext'
import { i18n } from '@/lib/i18n'
import { BIKES } from '@/lib/bikes'
import UserMenu from './UserMenu'

export const BG = '#07090f'
export const SURFACE = '#0c1118'
export const CARD = '#101821'
export const BORDER = '#1a2840'
export const GREEN = '#00ff99'
export const BLUE = '#1a5cff'
export const TEXT = '#dce8f4'
export const MUTED = '#7a90a8'
export const ORANGE = '#ffa502'
export const RED = '#ff4757'

export const inputStyle = {
  width: '100%', padding: '12px 14px', borderRadius: 10, border: `1px solid ${BORDER}`,
  background: CARD, color: TEXT, outline: 'none', boxSizing: 'border-box', fontSize: 16,
}

export const primaryButton = {
  width: '100%', padding: '15px 20px', background: GREEN, color: '#000', border: 'none',
  borderRadius: 12, fontWeight: 800, fontSize: 16, cursor: 'pointer',
  boxShadow: '0 4px 24px rgba(0,255,153,0.3)', letterSpacing: 0.3,
}

export const quietButton = {
  padding: '10px 16px', background: 'transparent', border: `1px solid ${BORDER}`,
  borderRadius: 10, color: MUTED, fontSize: 14, cursor: 'pointer',
}

export function PageShell({ title, children }) {
  const { lang } = useLang()
  return (
    <div style={{ background: '#030508', minHeight: '100vh', fontFamily: 'var(--font-geist-sans, Arial, sans-serif)' }}>
      <div style={{ maxWidth: 700, margin: '0 auto', background: BG, minHeight: '100vh', color: TEXT, boxShadow: '0 0 80px rgba(0,0,0,0.7)' }}>
        <div style={{ background: `linear-gradient(180deg, #0a1020 0%, ${SURFACE} 100%)`, borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ height: 4, background: `linear-gradient(90deg, ${BLUE}, ${GREEN}, ${BLUE})` }} />
          <div style={{ display: 'flex', alignItems: 'center', padding: '14px 16px 16px', gap: 10 }}>
            <Link href="/" style={{ color: MUTED, fontSize: 13, padding: '6px 10px', border: `1px solid ${BORDER}`, borderRadius: 8, flexShrink: 0 }}>
              {i18n[lang].back}
            </Link>
            <div style={{ flex: 1, textAlign: 'center', fontWeight: 800, fontSize: 18 }}>{title}</div>
            <UserMenu />
            <LangSwitcher />
          </div>
        </div>
        <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 16px 80px' }}>{children}</div>
      </div>
    </div>
  )
}

export function FieldLabel({ children, extra }) {
  return (
    <label style={{ display: 'block', marginBottom: 7, fontSize: 12, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: 0.8 }}>
      {children}
      {extra && <span style={{ marginLeft: 6, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>{extra}</span>}
    </label>
  )
}

export function DropList({ children, maxHeight }) {
  return (
    <div style={{
      position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
      background: '#141e2e', border: `1px solid ${BORDER}`, borderRadius: 10, marginTop: 4,
      maxHeight: maxHeight || 220, overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
    }}>
      {children}
    </div>
  )
}

export function DropItem({ children, onClick }) {
  return (
    <div onClick={onClick} style={{ padding: '11px 14px', cursor: 'pointer', borderBottom: `1px solid ${BORDER}`, color: TEXT, fontSize: 14 }}>
      {children}
    </div>
  )
}

export function BikeInput({ value, onChange }) {
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const matches = value ? BIKES.filter(b => b.includes(value.toLowerCase()) && b !== value) : []
  return (
    <div style={{ position: 'relative' }}>
      <input
        placeholder={i18n[lang].bike_search_placeholder}
        value={value}
        maxLength={60}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        onChange={e => { onChange(e.target.value); setOpen(true) }}
        style={inputStyle}
      />
      {open && matches.length > 0 && (
        <DropList maxHeight={200}>
          {matches.map(b => <DropItem key={b} onClick={() => { onChange(b); setOpen(false) }}>{b}</DropItem>)}
        </DropList>
      )}
    </div>
  )
}

export function Notice({ children, color = ORANGE }) {
  return (
    <div role="status" style={{ padding: '12px 14px', background: `${color}12`, border: `1px solid ${color}40`, borderRadius: 10, fontSize: 14, lineHeight: 1.5, marginBottom: 20 }}>
      {children}
    </div>
  )
}

export function SignInCard({ text }) {
  const { signIn } = useAuth()
  const { lang } = useLang()
  const T = i18n[lang]
  return (
    <div style={{ textAlign: 'center', padding: '40px 0' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🏍</div>
      <div style={{ fontSize: 16, lineHeight: 1.5, marginBottom: 24 }}>{text}</div>
      <button onClick={signIn} style={{
        width: '100%', maxWidth: 360, padding: '13px 20px', background: '#fff', color: '#1a1a1a',
        border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 15, cursor: 'pointer',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
      }}>
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
        {T.sign_in_google}
      </button>
      <div style={{ marginTop: 16, fontSize: 12, color: MUTED }}>
        {T.email_private} <Link href="/privacy" style={{ color: MUTED, textDecoration: 'underline' }}>{T.privacy_link}</Link>
      </div>
    </div>
  )
}
