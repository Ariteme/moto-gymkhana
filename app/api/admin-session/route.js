import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin'

export async function GET(request) {
  if (!await isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ token: process.env.ADMIN_PASSWORD })
}
