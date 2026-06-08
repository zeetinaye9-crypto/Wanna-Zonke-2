'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/components/auth/AuthProvider'
import type { UserRole } from '@prisma/client'

interface NavItem {
  href: string
  label: string
  // eslint-disable-next-line no-unused-vars
  icon: (active: boolean) => React.ReactNode
}

// ── Role nav configs ──────────────────────────────────────────────────────────

const STUDENT_NAV: NavItem[] = [
  { href: '/dashboard/student', label: 'Home',
    icon: a => <HomeIcon active={a} /> },
  { href: '/housing', label: 'Housing',
    icon: a => <HouseIcon active={a} /> },
  { href: '/inquiries', label: 'Inquiries',
    icon: a => <GroupIcon active={a} /> },
  { href: '/dashboard/student/wallet', label: 'Wallet',
    icon: a => <WalletIcon active={a} /> },
  { href: '/dashboard/student/profile', label: 'Profile',
    icon: a => <UserIcon active={a} /> },
]

const LANDOWNER_NAV: NavItem[] = [
  { href: '/dashboard/landowner', label: 'Home',        icon: a => <HomeIcon active={a} /> },
  { href: '/dashboard/landowner/properties', label: 'Properties', icon: a => <HouseIcon active={a} /> },
  { href: '/dashboard/landowner/bookings', label: 'Bookings',    icon: a => <BookIcon active={a} /> },
  { href: '/dashboard/landowner/invest', label: 'Invest',       icon: a => <TrendIcon active={a} /> },
  { href: '/dashboard/landowner/profile', label: 'Profile',     icon: a => <UserIcon active={a} /> },
]

const INVESTOR_NAV: NavItem[] = [
  { href: '/dashboard/investor', label: 'Home',        icon: a => <HomeIcon active={a} /> },
  { href: '/dashboard/investor/opportunities', label: 'Opportunities', icon: a => <TrendIcon active={a} /> },
  { href: '/dashboard/investor/portfolio', label: 'Portfolio', icon: a => <BookIcon active={a} /> },
  { href: '/dashboard/investor/wallet', label: 'Wallet',   icon: a => <WalletIcon active={a} /> },
  { href: '/dashboard/investor/profile', label: 'Profile',  icon: a => <UserIcon active={a} /> },
]

const PROVIDER_NAV: NavItem[] = [
  { href: '/dashboard/provider', label: 'Home',     icon: a => <HomeIcon active={a} /> },
  { href: '/dashboard/provider/bookings', label: 'Bookings', icon: a => <BookIcon active={a} /> },
  { href: '/dashboard/provider/testing', label: 'Testing',  icon: a => <StarIcon active={a} /> },
  { href: '/dashboard/provider/profile', label: 'Profile',  icon: a => <UserIcon active={a} /> },
]

const WHOLESALER_NAV: NavItem[] = [
  { href: '/dashboard/wholesaler', label: 'Home',    icon: a => <HomeIcon active={a} /> },
  { href: '/dashboard/wholesaler/orders', label: 'Orders',   icon: a => <BoxIcon active={a} /> },
  { href: '/dashboard/wholesaler/catalog', label: 'Catalog',  icon: a => <GroupIcon active={a} /> },
  { href: '/dashboard/wholesaler/wallet', label: 'Wallet',   icon: a => <WalletIcon active={a} /> },
  { href: '/dashboard/wholesaler/profile', label: 'Profile',  icon: a => <UserIcon active={a} /> },
]

const ADMIN_NAV: NavItem[] = [
  { href: '/dashboard/admin', label: 'Dashboard', icon: a => <HomeIcon active={a} /> },
  { href: '/dashboard/admin/users', label: 'Users',     icon: a => <GroupIcon active={a} /> },
  { href: '/dashboard/admin/properties', label: 'Properties', icon: a => <HouseIcon active={a} /> },
  { href: '/dashboard/admin/disputes', label: 'Disputes', icon: a => <StarIcon active={a} /> },
  { href: '/dashboard/admin/settings', label: 'Settings', icon: a => <UserIcon active={a} /> },
]

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  STUDENT: STUDENT_NAV,
  LANDOWNER: LANDOWNER_NAV,
  INVESTOR: INVESTOR_NAV,
  PROVIDER: PROVIDER_NAV,
  WHOLESALER: WHOLESALER_NAV,
  ADMIN: ADMIN_NAV,
}

export function RoleNav() {
  const { user, signOut } = useAuth()
  const pathname = usePathname()
  if (!user) return null

  const navItems = ROLE_NAV[user.role] ?? STUDENT_NAV

  const isActive = (href: string) =>
    href === `/dashboard/${user.role.toLowerCase()}`
      ? pathname === href
      : pathname.startsWith(href)

  return (
    <>
      {/* ── Desktop: side rail ────────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 min-h-screen glass-nav border-r border-white/30 border-b-0 px-4 py-6">
        {/* Logo */}
        <Link href={`/dashboard/${user.role.toLowerCase()}`} className="flex items-center gap-2.5 mb-8 group">
          <div className="w-9 h-9 rounded-lg bg-sac-green flex items-center justify-center shrink-0 group-hover:shadow-green-glow transition-shadow">
            <span className="text-white font-bold text-base">W</span>
          </div>
          <div>
            <p className="font-bold text-text-primary text-sm leading-tight">Wanna Zonke</p>
            <p className="text-[10px] text-text-secondary uppercase tracking-wider">{user.role.toLowerCase()}</p>
          </div>
        </Link>

        <nav className="flex-1 flex flex-col gap-1" aria-label="Main navigation">
          {navItems.map(item => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                  ${active
                    ? 'bg-sac-green text-white shadow-green-glow'
                    : 'text-text-secondary hover:bg-sac-green/8 hover:text-text-primary'}`}
              >
                <span className="w-5 h-5 shrink-0">{item.icon(active)}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* User info + logout */}
        <div className="mt-6 pt-6 border-t border-sac-green/10">
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-8 h-8 rounded-full bg-sac-green/10 flex items-center justify-center shrink-0">
              <span className="text-sac-green font-bold text-sm">
                {user.full_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text-primary truncate">{user.full_name}</p>
              <p className="text-xs text-text-secondary truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-text-secondary
                       hover:bg-status-error/8 hover:text-status-error transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Log out
          </button>
        </div>
      </aside>

      {/* ── Mobile: bottom tab bar ────────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 glass-nav border-t border-white/30 border-b-0 px-2 pb-safe"
           aria-label="Main navigation">
        <div className="flex items-center justify-around h-16">
          {navItems.slice(0, 5).map(item => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-touch min-h-touch justify-center
                  transition-all duration-150
                  ${active ? 'text-sac-green' : 'text-text-secondary'}`}
              >
                <span className={`w-5 h-5 ${active ? 'scale-110' : ''} transition-transform`}>
                  {item.icon(active)}
                </span>
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}

// ── Icon components ────────────────────────────────────────────────────────────
const stroke = (active: boolean) => active ? 2.5 : 1.5

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}
function HouseIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205l3 1m1.5.5l-1.5-.5M6.75 7.364V3h-3v18m3-13.636l10.5-3.819" />
    </svg>
  )
}
function WalletIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}
function GroupIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
    </svg>
  )
}
function UserIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}
function BookIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}
function TrendIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
    </svg>
  )
}
function StarIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
    </svg>
  )
}
function BoxIcon({ active }: { active: boolean }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={stroke(active)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  )
}
