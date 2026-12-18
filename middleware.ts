import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { computeAuthToken } from './lib/auth'

const PUBLIC_PREFIXES = ['/lock', '/api/auth', '/api/cleanup']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const cookie = request.cookies.get('clip_auth')?.value
  const expected = await computeAuthToken()

  if (cookie !== expected) {
    return NextResponse.redirect(new URL('/lock', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
