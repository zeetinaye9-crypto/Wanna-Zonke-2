import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import type { WholesalerProfileFull } from '@/types/prisma-relations'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Alert } from '@/components/ui/Badge'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Wholesaler Dashboard — Wanna Zonke' }

export default async function WholesalerDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await prisma.wholesalerProfile.findUnique({
    where: { id: user.id },
    include: {
      user: true,
      assigned_inquiries: {
        orderBy: { deadline: 'asc' },
        take: 10,
      },
    },
  }) as unknown as WholesalerProfileFull | null
  if (!profile) redirect('/login')

  const walletBalance = Number(profile.wallet_balance)
  const activeOrders = profile.assigned_inquiries.filter(i =>
    ['THRESHOLD_MET', 'OPEN'].includes(i.status)
  ).length
  const fulfilledOrders = profile.assigned_inquiries.filter(i => i.status === 'FULFILLED').length

  const STATUS_BADGE: Record<string, 'success' | 'gold' | 'gray' | 'error'> = {
    FULFILLED:     'success',
    THRESHOLD_MET: 'gold',
    OPEN:          'green' as 'success',
    FAILED:        'error',
    CANCELLED:     'gray',
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Wholesaler Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">{profile.business_name || 'Set up your business profile'}</p>
        </div>
        {!profile.verified && (
          <Badge variant="gold">Pending verification</Badge>
        )}
      </div>

      {!profile.verified && (
        <Alert variant="warning" title="Account pending verification" className="mb-6">
          An admin will verify your business before you appear in order assignments.
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Wallet balance" value={`$${walletBalance.toFixed(2)}`} accent
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" /></svg>}
        />
        <StatCard label="Active orders" value={activeOrders}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>}
        />
        <StatCard label="Fulfilled" value={fulfilledOrders}
          trend={fulfilledOrders > 0 ? { value: 'Completed', positive: true } : undefined}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard label="Fulfillment rating" value={`${Number(profile.fulfillment_rating).toFixed(1)}★`}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>}
        />
      </div>

      {/* Product categories */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Product catalog</h2>
            <Link href="/dashboard/wholesaler/profile" className="text-xs text-sac-green hover:underline">Edit →</Link>
          </div>
          <div className="glass-card p-4">
            {profile.product_categories.length === 0 ? (
              <p className="text-text-secondary text-sm">No product categories set yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.product_categories.map(cat => (
                  <Badge key={cat} variant="green" className="capitalize">{cat.replace('_', ' ')}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Incoming orders */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary">Assigned orders</h2>
          </div>
          {profile.assigned_inquiries.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-text-secondary text-sm">
                {profile.verified
                  ? 'No orders assigned yet. Orders come in when student inquiry thresholds are met.'
                  : 'Orders assigned after account verification.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.assigned_inquiries.map(inq => {
                const daysLeft = Math.ceil((new Date(inq.deadline).getTime() - Date.now()) / 86_400_000)
                return (
                  <div key={inq.id} className="glass-card p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="font-medium text-sm text-text-primary">{inq.title}</p>
                        <p className="text-xs text-text-secondary mt-0.5">
                          {inq.current_participants} students · Due {new Date(inq.deadline).toLocaleDateString('en-GB')}
                          {daysLeft > 0 && daysLeft <= 3 && (
                            <span className="text-status-error font-semibold"> · {daysLeft}d!</span>
                          )}
                        </p>
                      </div>
                      <Badge variant={STATUS_BADGE[inq.status] ?? 'gray'}>
                        {inq.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    {inq.status === 'THRESHOLD_MET' && (
                      <div className="flex gap-2 mt-2">
                        <button
                          className="flex-1 btn-primary text-xs py-1.5"
                          onClick={() => {}}
                        >
                          Confirm fulfillment
                        </button>
                        <button className="btn-ghost text-xs px-2 text-text-secondary">
                          View details
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Auto-reassignment warning */}
      <div className="mt-6">
        <Alert variant="info" title="Automated risk transfer">
          If you don&#39;t confirm an assigned order within the platform timeframe, it will be automatically
          reassigned to the next qualified wholesaler and your fulfillment rating will be affected.
        </Alert>
      </div>
    </div>
  )
}
