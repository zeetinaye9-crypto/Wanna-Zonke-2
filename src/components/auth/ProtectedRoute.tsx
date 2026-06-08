'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/AuthProvider'
import type { UserRole } from '@prisma/client'
import { ROLE_DASHBOARD } from '@/lib/auth.shared'

interface ProtectedRouteProps {
  children: ReactNode
  /** Which roles may view this route. Omit to allow any authenticated user. */
  allowedRoles?: UserRole[]
  /** Where to send an unauthenticated visitor. Defaults to /login */
  redirectTo?: string
}

/**
 * Client-side guard. The real security is in middleware.ts (server-side).
 * This component handles the loading state and gives instant client feedback
 * before the server-enforced redirect fires.
 */
export function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return

    if (!user) {
      const loginUrl = new URL(redirectTo, window.location.origin)
      loginUrl.searchParams.set('redirect', window.location.pathname)
      router.replace(loginUrl.toString())
      return
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(ROLE_DASHBOARD[user.role] ?? '/')
    }
  }, [user, loading, allowedRoles, redirectTo, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-page">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-sac-green/20 border-t-sac-green animate-spin" />
          <p className="text-sm text-text-secondary">Loading your dashboard…</p>
        </div>
      </div>
    )
  }

  if (!user) return null
  if (allowedRoles && !allowedRoles.includes(user.role)) return null

  return <>{children}</>
}
