import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { StudentProfileFull } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Alert } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'
import { InquiryCard, type InquiryCardData } from '@/components/inquiry/InquiryCard'

export const metadata: Metadata = { title: 'Dashboard — Wanna Zonke' }

export default async function StudentDashboardPage({
  searchParams,
}: {
  searchParams: { onboarding?: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const profile = await prisma.studentProfile.findUnique({
    where: { id: user.id },
    include: {
      user: true,
      bookings: {
        where: { status: { in: ['CONFIRMED', 'PENDING_PAYMENT'] } },
        include: { property: { select: { title: true, monthly_rent: true, status: true } } },
        orderBy: { created_at: 'desc' },
        take: 3,
      },
      inquiry_participations: {
        where: { status: { in: ['JOINED', 'LOCKED'] } },
        include: { inquiry: { select: { title: true, current_participants: true, threshold_participants: true, deadline: true, status: true, inquiry_type: true, product_service_details: true } } },
        orderBy: { joined_at: 'desc' },
        take: 3,
      },
    },
  }) as unknown as StudentProfileFull | null

  if (!profile) redirect('/login')

  const walletBalance = Number(profile.wallet_balance)
  const firstName = profile.user.full_name.split(' ')[0]
  const showWalletPrompt = searchParams.onboarding === 'wallet'

  const BOOKING_STATUS_BADGE: Record<string, 'success' | 'gold' | 'gray' | 'error'> = {
    CONFIRMED:       'success',
    PENDING_PAYMENT: 'gold',
    COMPLETED:       'gray',
    CANCELLED:       'error',
    REFUNDED:        'gray',
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          Good {getGreeting()}, {firstName}! 👋
        </h1>
        <p className="text-text-secondary text-sm mt-1">
          {profile.user.is_verified
            ? "Here's what's happening with your account."
            : 'Please verify your email to unlock all features.'}
        </p>
      </div>

      {/* Email verification banner */}
      {!profile.user.is_verified && (
        <Alert variant="warning" title="Verify your email" className="mb-6">
          Check your inbox and click the verification link to activate booking and payments.
        </Alert>
      )}

      {/* Wallet setup prompt (from onboarding skip → clicked "Set up wallet") */}
      {showWalletPrompt && (
        <div className="glass-card p-5 mb-6 border-sac-green/20 bg-sac-green/5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-sac-green flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-text-primary text-sm">Set up your Shereni Wallet</p>
              <p className="text-xs text-text-secondary mt-0.5">Add funds to start booking properties and joining group orders.</p>
            </div>
            <Link href="/dashboard/student/wallet" className="btn-primary text-xs px-4">
              Add funds
            </Link>
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Wallet balance"
          value={`$${walletBalance.toFixed(2)}`}
          accent
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
            </svg>
          }
        />
        <StatCard
          label="Total bookings"
          value={profile.total_bookings}
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205l3 1m1.5.5l-1.5-.5M6.75 7.364V3h-3v18m3-13.636l10.5-3.819" />
            </svg>
          }
        />
        <StatCard
          label="Active inquiries"
          value={profile.joined_inquiries}
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
          }
        />
        <StatCard
          label="University"
          value={profile.user.university?.split(' ').map(w => w[0]).join('') ?? '—'}
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
            </svg>
          }
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent bookings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">My Bookings</h2>
            <Link href="/dashboard/student/bookings" className="text-xs text-sac-green hover:underline">See all →</Link>
          </div>
          {profile.bookings.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-text-secondary text-sm mb-3">No bookings yet.</p>
              <Link href="/housing" className="btn-primary text-sm px-4">
                Browse housing
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.bookings.map(booking => (
                <div key={booking.id} className="glass-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-text-primary truncate">
                        {booking.property.title}
                      </p>
                      <p className="text-xs text-text-secondary mt-0.5">
                        ${Number(booking.property.monthly_rent).toFixed(0)}/month · from {new Date(booking.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <Badge variant={BOOKING_STATUS_BADGE[booking.status] ?? 'gray'}>
                      {booking.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active inquiries */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">My Inquiries</h2>
            <Link href="/inquiries" className="text-xs text-sac-green hover:underline">See all →</Link>
          </div>
          {(() => {
            // Filter to active: deadline in future AND not yet at threshold
            const active = profile.inquiry_participations.filter(p => {
              const deadlineMs = new Date(p.inquiry.deadline).getTime()
              const notExpired = deadlineMs > Date.now()
              const notMet     = p.inquiry.current_participants < p.inquiry.threshold_participants
              return notExpired && notMet
            })

            if (active.length === 0) {
              return (
                <div className="glass-card p-6 text-center">
                  <p className="text-text-secondary text-sm mb-3">
                    You haven&#39;t joined any active inquiries.
                  </p>
                  <Link href="/inquiries" className="btn-primary text-sm px-4">
                    Browse open inquiries →
                  </Link>
                </div>
              )
            }

            // Map participation data to InquiryCardData shape
            const cards: InquiryCardData[] = active.map(p => {
              const inq = p.inquiry as typeof p.inquiry & {
                inquiry_type:            string
                product_service_details: Record<string, unknown> | null
              }
              const details = inq.product_service_details
              return {
                id:               p.inquiry_id,
                title:            p.inquiry.title,
                type:             inq.inquiry_type as 'COSMETICS' | 'GROOMING',
                targetPrice:      typeof details?.target_price_usd    === 'number' ? details.target_price_usd    : null,
                quantity:         typeof details?.quantity_per_person  === 'number' ? details.quantity_per_person  : null,
                threshold:        p.inquiry.threshold_participants,
                participantsCount: p.inquiry.current_participants,
                deadline:         new Date(p.inquiry.deadline).toISOString(),
                status:           p.inquiry.status,
              }
            })

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cards.map(inq => (
                  <InquiryCard key={inq.id} inquiry={inq} />
                ))}
              </div>
            )
          })()}
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-8">
        <h2 className="font-semibold text-text-primary mb-3">Quick actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/housing', label: 'Browse housing', emoji: '🏠' },
            { href: '/inquiries/new?type=COSMETICS', label: 'Start group buy', emoji: '💄' },
            { href: '/inquiries/new?type=GROOMING', label: 'Book grooming', emoji: '✂️' },
            { href: '/dashboard/student/wallet', label: 'Add wallet funds', emoji: '💳' },
          ].map(action => (
            <Link
              key={action.href}
              href={action.href}
              className="glass-card p-4 flex flex-col items-center gap-2 text-center hover:border-sac-green/30 hover:bg-sac-green/5 transition-all"
            >
              <span className="text-2xl">{action.emoji}</span>
              <span className="text-xs font-medium text-text-primary">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
