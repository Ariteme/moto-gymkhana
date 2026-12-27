'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

const RETURN_KEY = 'returnTo'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// Where to go after signing in; only paths of this site
export function takeReturnPath() {
  const path = sessionStorage.getItem(RETURN_KEY)
  sessionStorage.removeItem(RETURN_KEY)
  return path && /^\/(?![/\\])/.test(path) ? path : '/'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  // { userId, isAdmin, token }: the server's answer for that user
  const [admin, setAdmin] = useState(null)
  // { userId, rider, claim, error }: who the signed-in user is on the site
  const [profile, setProfile] = useState(null)
  const userId = user?.id

  const refreshProfile = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('profiles')
      .select('rider:riders!profiles_rider_id_fkey(id, name, bike), claim:riders!profiles_claimed_rider_id_fkey(id, name)')
      .eq('user_id', userId).maybeSingle()
    setProfile({ userId, rider: data?.rider ?? null, claim: data?.claim ?? null, error: error?.message ?? null })
  }, [userId])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setSessionChecked(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Once per user, not on every auth event (those also fire on tab focus)
  useEffect(() => {
    if (!userId) return
    let current = true
    async function check() {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-session', { headers: { Authorization: `Bearer ${session?.access_token}` } })
      return res.ok ? { isAdmin: true, token: (await res.json()).token ?? null } : { isAdmin: false, token: null }
    }
    check().catch(() => ({ isAdmin: false, token: null }))
      .then(answer => { if (current) setAdmin({ userId, ...answer }) })
    return () => { current = false }
  }, [userId])

  useEffect(() => { refreshProfile() }, [refreshProfile])

  const signIn = () => {
    sessionStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search)
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  const adminAnswer = admin?.userId === userId ? admin : null
  return (
    <AuthContext.Provider value={{
      user, signIn, signOut, refreshProfile,
      isAdmin: adminAnswer?.isAdmin === true,
      adminToken: adminAnswer?.token ?? null,
      authLoading: !sessionChecked || Boolean(userId && !adminAnswer),
      // Never show the previous user's profile while the new one loads
      profile: profile && profile.userId === userId ? profile : null,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
