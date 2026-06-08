import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { Badge } from '@/components/ui/Badge'
import { checkRefundEligibility } from '@/lib/platform'
import type { Metadata } from 'next'
import { RefundButton } from '@/components/booking/RefundButton'

export const metadata: Metadata = { title: 'My Bookings' }
export const dynamic = 'force-dynamic'

const STATUS_BADGE: Record<string, 'success' | 'gold' | 'gray' | 'error'> = {
  CONFIRMED:       'success',
  PENDING_PAYMENT: 'gold',
  COMPLETED:       'gray',
  CANCELLED:       'error',
  REFUNDED:        'gray',
}

export default async function StudentBookingsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const bookings = await prisma.booking.findMany({
    where: { student_id: user.id },
    include: {
      property: {
        select: { id: true, title: true, property_type: true, monthly_rent: true, photos: true },
      },
    },
    orderBy: { created_at: 'desc' },
  }) as unknown as import('@/types/prisma-relations').BookingFull[]

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/student" className="text-text-secondary hover:text-text-primary transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-text-primary">My Bookings</h1>
      </div>

      {bookings.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-sac-green/10 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-sac-green/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18" />
            </svg>
          </div>
          <p className="text-text-secondary mb-4">You haven&#39;t made any bookings yet.</p>
          <Link href="/housing" className="btn-primary">Browse housing</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => {
            const refund = checkRefundEligibility(booking.created_at)
            const isConfirmed = booking.status === 'CONFIRMED'
            const moveIn = new Date(booking.start_date)
            const moveOut = new Date(moveIn)
            moveOut.setMonth(moveOut.getMonth() + booking.duration_months)

            return (
              <div key={booking.id} className="glass-card overflow-hidden">
                <div className="p-5">
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <Link
                        href={`/housing/${booking.property_id}`}
                        className="font-semibold text-text-primary hover:text-sac-green transition-colors line-clamp-1"
                      >
                        {booking.property.title}
                      </Link>
                      <p className="text-xs text-text-secondary mt-0.5 capitalize">
                        {booking.property.property_type.toLowerCase().replace('_', ' ')} ·{' '}
                        ${Number(booking.property.monthly_rent).toFixed(0)}/month
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[booking.status] ?? 'gray'}>
                      {booking.status.replace('_', ' ')}
                    </Badge>
                  </div>

                  {/* Dates grid */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-sac-green/5 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-text-secondary font-medium uppercase tracking-wide mb-0.5">Move in</p>
                      <p className="text-sm font-bold text-text-primary">
                        {moveIn.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </p>
                      <p className="text-[10px] text-text-secondary">{moveIn.getFullYear()}</p>
                    </div>
                    <div className="bg-sac-green/5 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-text-secondary font-medium uppercase tracking-wide mb-0.5">Duration</p>
                      <p className="text-sm font-bold text-text-primary">{booking.duration_months}mo</p>
                    </div>
                    <div className="bg-sac-green/5 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-text-secondary font-medium uppercase tracking-wide mb-0.5">Fee paid</p>
                      <p className="text-sm font-bold text-sac-green">${Number(booking.booking_fee).toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Confirmed: view full details */}
                  {isConfirmed && (
                    <Link
                      href={`/housing/${booking.property_id}`}
                      className="w-full btn-primary text-sm flex items-center justify-center gap-2 mb-3"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                      </svg>
                      View landlord details &amp; address
                    </Link>
                  )}

                  {/* Refund section */}
                  {isConfirmed && booking.refund_status !== 'PENDING' && booking.refund_status !== 'APPROVED' && (
                    <div className={`rounded-xl p-3 text-xs ${refund.eligible ? 'bg-status-success/8 border border-status-success/20' : 'bg-sac-green/5 border border-sac-green/10'}`}>
                      <p className={`font-semibold mb-1 ${refund.eligible ? 'text-status-success' : 'text-text-secondary'}`}>
                        {refund.eligible ? '✓ Refund available' : '✗ Refund window closed'}
                      </p>
                      <p className="text-text-secondary">{refund.reason}</p>
                      {refund.eligible && (
                        <RefundButton bookingId={booking.id} fee={Number(booking.booking_fee)} />
                      )}
                    </div>
                  )}

                  {booking.refund_status === 'PENDING' && (
                    <div className="bg-sac-gold/15 border border-sac-gold/30 rounded-xl p-3 text-xs">
                      <p className="font-semibold text-sac-green-800">Refund in progress</p>
                      <p className="text-text-secondary mt-0.5">Your refund of ${Number(booking.booking_fee).toFixed(2)} is being processed to your Shereni Wallet.</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
