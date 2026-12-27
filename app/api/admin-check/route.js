import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin'

export async function GET(request) {
  return NextResponse.json({ isAdmin: await isAdmin(request) })
}
