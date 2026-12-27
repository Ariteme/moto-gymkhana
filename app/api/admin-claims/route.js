import { NextResponse } from 'next/server'
import { adminClient, isAdmin } from '@/lib/admin'

// GET  → riders that signed-in users say are them
export async function GET(request) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const admin = adminClient()
  const { data, error } = await admin.from('profiles')
    .select('user_id, rider:riders!profiles_claimed_rider_id_fkey(id, name)')
    .not('claimed_rider_id', 'is', null)
    .order('created_at')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const claims = await Promise.all(data.map(async ({ user_id, rider }) => {
    const { data: found } = await admin.auth.admin.getUserById(user_id)
    return {
      userId: user_id,
      rider,
      email: found?.user?.email ?? null,
      accountName: found?.user?.user_metadata?.full_name ?? null,
    }
  }))
  return NextResponse.json({ claims })
}

// POST  { userId, riderId, approve }  → link the rider to the user, or refuse
export async function POST(request) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { userId, riderId, approve } = await request.json().catch(() => ({}))
  if (!userId || !riderId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  // Matching riderId too: the user may have picked another rider since the admin looked
  const { data, error } = await adminClient().from('profiles')
    .update({ rider_id: approve ? riderId : null, claimed_rider_id: null })
    .eq('user_id', userId).eq('claimed_rider_id', riderId).select('user_id')
  if (error?.code === '23505') return NextResponse.json({ error: 'This rider is already linked to another account' }, { status: 409 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data.length) return NextResponse.json({ error: 'Request not found, reload the page' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
