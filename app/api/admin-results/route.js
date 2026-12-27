import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

async function isAdmin(request) {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return false
  const { data: { user }, error } = await adminClient().auth.getUser(auth.slice(7))
  if (error || !user?.email) return false
  const emails = (process.env.ADMIN_EMAILS || '')
    .split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
  return emails.includes(user.email.toLowerCase())
}

async function changeResult(request, change) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await request.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  const { data, error } = await change(adminClient().from('results')).eq('id', id).select('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data.length) return NextResponse.json({ error: 'Result not found' }, { status: 404 })
  return NextResponse.json({ ok: true })
}

// PATCH  { id }  → approve result
export async function PATCH(request) {
  return changeResult(request, results => results.update({ approved: true }))
}

// DELETE  { id }  → delete result
export async function DELETE(request) {
  return changeResult(request, results => results.delete())
}
