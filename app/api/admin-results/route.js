import { NextResponse } from 'next/server'
import { adminClient, isAdmin } from '@/lib/admin'

async function changeResult(request, change) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  if (!body.id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  const { data, error } = await change(adminClient().from('results'), body).eq('id', body.id).select('id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data.length) return NextResponse.json({ error: 'Result not found' }, { status: 404 })
  return NextResponse.json({ ok: true })
}

// GET  → all results, including unapproved ones that the public key cannot read
export async function GET(request) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await adminClient().from('results')
    .select('id, map_name, lap_time, bike, youtube_url, approved, rejected, reject_reason, created_at, riders(name, id)')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ results: data })
}

// PATCH  { id }  → approve;  { id, reject: true, reason }  → reject
export async function PATCH(request) {
  return changeResult(request, (results, { reject, reason }) => results.update(reject
    ? { approved: false, rejected: true, reject_reason: String(reason || '').trim().slice(0, 300) || null }
    : { approved: true, rejected: false, reject_reason: null }))
}

// DELETE  { id }  → delete result
export async function DELETE(request) {
  return changeResult(request, results => results.delete())
}
