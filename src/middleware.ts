import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { UserRole } from '@prisma/client'
import { ROLE_ROUTES } from '@/types'

// Routes accessible without authentication
const AUTH_ROUTES = ['/login', '/signup', '/verify-email', '/reset-password']

// Which roles are allowed on each route prefix
const ROLE_REQUIRED: Record<string, UserRole[]> = {
  '/dashboard/student':    ['STUDENT'],
  '/dashboard/landowner':  ['LANDOWNER'],
  '/dashboard/investor':   ['INVESTOR'],
  '/dashboard/provider':   ['PROVIDER'],
  '/dashboard/wholesaler': ['WHOLESALER'],
  '/dashboard/admin':      ['ADMIN'],
  '/api/admin':            ['ADMIN'],
  '/api/properties':       ['LANDOWNER', 'ADMIN'],  // POST/PUT/DELETE only — GET is public
  '/api/bookings':         ['STUDENT', 'LANDOWNER', 'ADMIN'],
  '/api/inquiries':        ['STUDENT', 'ADMIN'],
  '/api/investments':      ['INVESTOR', 'ADMIN'],
  '/api/investment-proposals': ['LANDOWNER', 'INVESTOR', 'ADMIN'],
  '/api/wallet':           ['STUDENT', 'LANDOWNER', 'INVESTOR', 'PROVIDER', 'WHOLESALER', 'ADMIN'],
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname

  // Redirect authenticated users away from auth pages
  if (user && AUTH_ROUTES.some(r => pathname.startsWith(r))) {
    const role = user.user_metadata?.role as UserRole
    const destination = role ? ROLE_ROUTES[role] : '/dashboard'
    return NextResponse.redirect(new URL(destination, request.url))
  }

  // Check role requirements for protected routes
  const requiredRoles = Object.entries(ROLE_REQUIRED).find(
    ([prefix]) => pathname.startsWith(prefix)
  )?.[1]

  if (requiredRoles) {
    if (!user) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }

    const userRole = user.user_metadata?.role as UserRole
    if (!requiredRoles.includes(userRole)) {
      // Authenticated but wrong role — send to their own dashboard
      return NextResponse.redirect(new URL(ROLE_ROUTES[userRole] ?? '/', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
