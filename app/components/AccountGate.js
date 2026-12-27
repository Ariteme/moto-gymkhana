'use client'

import { useAuth } from '@/lib/AuthContext'
import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'
import { Notice, SignInCard, quietButton, MUTED } from './ui'
import ProfileSetup from './ProfileSetup'

// Shows children(rider) only to a signed-in user with a rider profile
export default function AccountGate({ signInText, children }) {
  const { user, authLoading, profile, refreshProfile } = useAuth()
  const { lang } = useLang()
  const T = i18n[lang]

  if (!user && !authLoading) return <SignInCard text={signInText} />
  if (!user || !profile) return <div style={{ textAlign: 'center', padding: '64px 0', color: MUTED }}>{T.loading}</div>
  if (profile.error) return <>
    <Notice>{T.profile_failed}</Notice>
    <button onClick={refreshProfile} style={quietButton}>{T.retry}</button>
  </>
  if (!profile.rider) return <ProfileSetup />
  return children(profile.rider)
}
