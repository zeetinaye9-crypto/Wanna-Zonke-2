'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@prisma/client'
import { ROLE_DASHBOARD } from '@/lib/auth.shared'
import { useRouter } from 'next/navigation'

interface AuthUser {
  id: string
  email: string
  role: UserRole
  full_name: string
  is_verified: boolean
  university?: string | null
}

interface AuthContextValue {
  user: AuthUser | null
  session: Session | null
  loading: boolean
  // eslint-disable-next-line no-unused-vars
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = createClient()
  const router = useRouter()
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const buildAuthUser = useCallback((supabaseUser: User): AuthUser => ({
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    role: supabaseUser.user_metadata?.role as UserRole,
    full_name: supabaseUser.user_metadata?.full_name ?? '',
    is_verified: supabaseUser.email_confirmed_at != null,
    university: supabaseUser.user_metadata?.university ?? null,
  }), [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ? buildAuthUser(session.user) : null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        setUser(session?.user ? buildAuthUser(session.user) : null)
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase, buildAuthUser])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (!data.user) return { error: 'Sign in failed.' }

    const role = data.user.user_metadata?.role as UserRole
    const destination = ROLE_DASHBOARD[role] ?? '/'
    router.push(destination)
    return { error: null }
  }, [supabase, router])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    router.push('/')
  }, [supabase, router])

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
