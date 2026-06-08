import type { ReactNode } from 'react'
import { AuthProvider } from '@/components/auth/AuthProvider'
import { RoleNav } from '@/components/dashboard/nav/RoleNav'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen gradient-page">
        <RoleNav />
        {/* Main content — padded on mobile for bottom tab bar */}
        <main className="flex-1 min-w-0 pb-20 lg:pb-0">
          {children}
        </main>
      </div>
    </AuthProvider>
  )
}
