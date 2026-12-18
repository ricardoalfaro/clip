import { NextRequest, NextResponse } from 'next/server'
import { computeAuthToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { password } = body as { password: string }

  if (!password || password !== process.env.CLIP_PASSWORD) {
    return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 })
  }

  const token = await computeAuthToken()

  const response = NextResponse.json({ ok: true })
  response.cookies.set('clip_auth', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  })

  return response
}
