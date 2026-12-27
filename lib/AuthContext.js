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
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminToken, setAdminToken] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  // { userId, rider, claim, error }: who the signed-in user is on the site
  const [profile, setProfile] = useState(null)
  const userId = user?.id

  const resolveAdmin = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
      setIsAdmin(false)
      setAdminToken(null)
      return
    }
    const headers = { Authorization: `Bearer ${session.access_token}` }
    const checkRes = await fetch('/api/admin-check', { headers })
    const check = await checkRes.json().catch(() => ({}))
    const admin = check.isAdmin === true
    const sess = admin
      ? await fetch('/api/admin-session', { headers }).then(r => r.json()).catch(() => ({}))
      : {}
    setIsAdmin(admin)
    setAdminToken(sess.token ?? null)
  }, [])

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
      if (session?.user) {
        resolveAdmin().catch(() => {}).finally(() => setAuthLoading(false))
      } else {
        setAuthLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        resolveAdmin().catch(() => {})
      } else {
        setIsAdmin(false)
        setAdminToken(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [resolveAdmin])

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
    setIsAdmin(false)
    setAdminToken(null)
  }

  return (
    <AuthContext.Provider value={{
      user, isAdmin, adminToken, authLoading, signIn, signOut, refreshProfile,
      // Never show the previous user's profile while the new one loads
      profile: profile && profile.userId === userId ? profile : null,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
