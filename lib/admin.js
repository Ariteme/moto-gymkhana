import { createClient } from '@supabase/supabase-js'

// Server only: the service role bypasses all access rules
export function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

// True if the request carries a valid session of someone listed in ADMIN_EMAILS
export async function isAdmin(request) {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return false
  const { data: { user }, error } = await adminClient().auth.getUser(auth.slice(7))
  if (error || !user?.email || !user.email_confirmed_at) return false
  const emails = (process.env.ADMIN_EMAILS || '')
    .split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
  return emails.includes(user.email.toLowerCase())
}
