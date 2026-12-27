import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request) {
  const { password, mergeFrom, mergeTo } = await request.json()

  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!mergeFrom || !mergeTo || mergeFrom === mergeTo) {
    return NextResponse.json({ error: 'Invalid rider IDs' }, { status: 400 })
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  // Keep the account link: move it to the surviving rider
  const { data: links, error: linksErr } = await admin
    .from('profiles').select('user_id, rider_id').in('rider_id', [mergeFrom, mergeTo])
  if (linksErr) {
    return NextResponse.json({ error: 'Failed to read accounts: ' + linksErr.message }, { status: 500 })
  }
  if (links.length === 2) {
    return NextResponse.json({ error: 'Both riders are linked to accounts' }, { status: 409 })
  }

  const { error: updateErr } = await admin
    .from('results')
    .update({ rider_id: mergeTo })
    .eq('rider_id', mergeFrom)

  if (updateErr) {
    return NextResponse.json({ error: 'Failed to reassign results: ' + updateErr.message }, { status: 500 })
  }

  if (links[0]?.rider_id === mergeFrom) {
    const { error: linkErr } = await admin
      .from('profiles').update({ rider_id: mergeTo }).eq('rider_id', mergeFrom)
    if (linkErr) {
      return NextResponse.json({ error: 'Failed to move the account: ' + linkErr.message }, { status: 500 })
    }
  }

  const { error: deleteErr } = await admin
    .from('riders')
    .delete()
    .eq('id', mergeFrom)

  if (deleteErr) {
    return NextResponse.json({ error: 'Failed to delete rider: ' + deleteErr.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
