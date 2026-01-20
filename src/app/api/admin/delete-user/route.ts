import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || ''

export async function POST(req: Request) {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('Supabase URL or service role key not set for admin delete-user route')
    return NextResponse.json({ error: 'Server misconfiguration: missing service role key' }, { status: 500 })
  }

  try {
    const body = await req.json()
    const userId = body?.userId
    if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })

    const admin = createClient(SUPABASE_URL, SERVICE_KEY)

    // Delete auth user
    try {
      const { data: delData, error: authError } = await admin.auth.admin.deleteUser(userId)
      if (authError) {
        console.error('Error deleting auth user:', authError)
        return NextResponse.json({ error: authError.message || authError }, { status: 500 })
      }
      console.log('Auth delete result:', delData)
    } catch (authEx) {
      console.error('Exception while deleting auth user:', authEx)
      return NextResponse.json({ error: String(authEx) }, { status: 500 })
    }

    // Also delete profile row
    try {
      const { data: profileDel, error: profileError } = await admin.from('profiles').delete().eq('id', userId)
      if (profileError) {
        console.error('Error deleting profile row:', profileError)
        // non-fatal but report
        return NextResponse.json({ error: profileError.message || profileError }, { status: 500 })
      }
      console.log('Profile delete result:', profileDel)
    } catch (profEx) {
      console.error('Exception deleting profile row:', profEx)
      return NextResponse.json({ error: String(profEx) }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Exception in delete-user route:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
