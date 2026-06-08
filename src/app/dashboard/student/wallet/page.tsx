import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import {
  buildWalletSummary,
  TX_FILTER_TABS,
  TX_PAGE_SIZE,
  type TxFilterKey,
} from '@/lib/wallet'
import { WalletBalanceCard }  from '@/components/wallet/WalletBalanceCard'
import { WalletActions }      from '@/components/wallet/WalletActions'
import { TransactionFilters } from '@/components/wallet/TransactionFilters'
import { TransactionRow, type TransactionRowData } from '@/components/wallet/TransactionRow'
import { Pagination }         from '@/components/wallet/Pagination'
import { VerificationCenter } from '@/components/wallet/VerificationCenter'
import { TierThresholdLegend } from '@/components/wallet/TierBadge'

export const metadata: Metadata = { title: 'Shereni Wallet' }
export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { page?: string; filter?: string; tab?: string }
}

type ActiveTab = 'history' | 'verification'

export default async function WalletPage({ searchParams }: PageProps) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/dashboard/student/wallet')

  const activeTab = (searchParams.tab === 'verification' ? 'verification' : 'history') as ActiveTab
  const page      = Math.max(1, parseInt(searchParams.page   ?? '1'))
  const filterKey = (searchParams.filter ?? 'ALL') as TxFilterKey
  const filterTab = TX_FILTER_TABS.find(t => t.key === filterKey)
  const filterTypes = filterTab?.types ? [...filterTab.types] as string[] : null

  // ── Data ───────────────────────────────────────────────────────────────────
  const [studentProfile, transactions, totalCount, allTxForSummary, pendingCodeCount] =
    await Promise.all([
      prisma.studentProfile.findUnique({
        where: { id: user.id },
        select: { wallet_balance: true },
      }),

      prisma.transaction.findMany({
        where: {
          user_id: user.id,
          ...(filterTypes ? { transaction_type: { in: filterTypes } } : {}),
        },
        orderBy: { created_at: 'desc' },
        skip:  (page - 1) * TX_PAGE_SIZE,
        take:  TX_PAGE_SIZE,
        select: {
          id: true, transaction_type: true, amount: true, fee: true,
          status: true, payment_method: true, reference_id: true,
          created_at: true, code_verified_at: true,
        },
      }),

      prisma.transaction.count({
        where: {
          user_id: user.id,
          ...(filterTypes ? { transaction_type: { in: filterTypes } } : {}),
        },
      }),

      prisma.transaction.findMany({
        where:  { user_id: user.id },
        select: { status: true, amount: true, transaction_type: true },
      }),

      // Count unread CODE_GENERATED notifications for badge
      prisma.notification.count({
        where: { user_id: user.id, type: 'CODE_GENERATED', read: false },
      }),
    ])

  if (!studentProfile) redirect('/login')

  const walletBalance = typeof studentProfile.wallet_balance === 'number'
    ? studentProfile.wallet_balance
    : (studentProfile.wallet_balance as unknown as { toNumber(): number }).toNumber()

  const summary    = buildWalletSummary(walletBalance, allTxForSummary)
  const totalPages = Math.ceil(totalCount / TX_PAGE_SIZE)

  const filterCounts = {
    ALL:      allTxForSummary.length,
    DEPOSITS: allTxForSummary.filter(t => ['DEPOSIT', 'REFUND'].includes(t.transaction_type)).length,
    PAYMENTS: allTxForSummary.filter(t => ['BOOKING_FEE', 'SERVICE_PAYMENT', 'INVESTMENT', 'WITHDRAWAL'].includes(t.transaction_type)).length,
    REFUNDS:  allTxForSummary.filter(t => t.transaction_type === 'REFUND').length,
  } as Record<TxFilterKey, number>

  const serialisedTx: TransactionRowData[] = transactions.map(tx => ({
    id:               tx.id,
    transaction_type: tx.transaction_type,
    amount:  typeof tx.amount === 'number' ? tx.amount : (tx.amount as unknown as { toNumber(): number }).toNumber(),
    fee:     typeof tx.fee    === 'number' ? tx.fee    : (tx.fee    as unknown as { toNumber(): number }).toNumber(),
    status:           tx.status,
    payment_method:   tx.payment_method,
    reference_id:     tx.reference_id,
    created_at:       tx.created_at.toISOString(),
    code_verified_at: tx.code_verified_at?.toISOString() ?? null,
  }))

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-2xl mx-auto">

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/student"
          className="text-text-secondary hover:text-text-primary transition-colors"
          aria-label="Back to dashboard">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-text-primary">Shereni Wallet</h1>
      </div>

      {/* Balance card */}
      <div className="mb-5">
        <WalletBalanceCard summary={summary} />
      </div>

      {/* Action buttons — deposit opens modal, withdraw is a link */}
      <WalletActions />

      {/* Mobile money badges */}
      <div className="flex gap-2 flex-wrap mb-6">
        {['EcoCash', 'InnBucks', 'OneMoney', "O'Mari"].map(m => (
          <span key={m} className="badge badge-green text-xs">{m}</span>
        ))}
      </div>

      {/* ── Tab navigation ───────────────────────────────────────────────── */}
      <div className="flex gap-1 bg-sac-green/6 p-1 rounded-xl mb-5" role="tablist">
        <Link
          href="?tab=history"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg
                      text-xs font-semibold transition-all duration-150
                      ${activeTab === 'history'
                        ? 'bg-sac-green text-white shadow-sm'
                        : 'text-text-secondary hover:text-text-primary hover:bg-sac-green/8'}`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
          </svg>
          History
          {allTxForSummary.length > 0 && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold
              ${activeTab === 'history' ? 'bg-white/20 text-white' : 'bg-sac-green/10 text-sac-green'}`}>
              {allTxForSummary.length}
            </span>
          )}
        </Link>

        <Link
          href="?tab=verification"
          role="tab"
          aria-selected={activeTab === 'verification'}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg
                      text-xs font-semibold transition-all duration-150
                      ${activeTab === 'verification'
                        ? 'bg-sac-green text-white shadow-sm'
                        : 'text-text-secondary hover:text-text-primary hover:bg-sac-green/8'}`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
          </svg>
          Verification Center
          {pendingCodeCount > 0 && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold
              ${activeTab === 'verification' ? 'bg-white/20 text-white' : 'bg-status-error/15 text-status-error'}`}>
              {pendingCodeCount}
            </span>
          )}
        </Link>
      </div>

      {/* ── Tab: Transaction history ─────────────────────────────────────── */}
      {activeTab === 'history' && (
        <>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-text-primary text-sm">All transactions</h2>
            <span className="text-xs text-text-secondary">{totalCount} total</span>
          </div>

          {/* Type filters */}
          <div className="mb-4">
            <Suspense>
              <TransactionFilters activeFilter={filterKey} counts={filterCounts} />
            </Suspense>
          </div>

          <div className="glass-card overflow-hidden">
            {serialisedTx.length === 0 ? (
              <div className="py-16 text-center">
                <div className="w-14 h-14 rounded-full bg-sac-green/8 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-sac-green/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
                  </svg>
                </div>
                <p className="text-text-secondary text-sm font-medium">No transactions</p>
                {filterKey !== 'ALL' && (
                  <p className="text-xs text-text-secondary mt-1">
                    <Link href="?tab=history&filter=ALL&page=1"
                      className="text-sac-green font-semibold hover:underline">
                      View all transactions
                    </Link>
                  </p>
                )}
              </div>
            ) : (
              <>
                {serialisedTx.map(tx => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
                <Suspense>
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    totalItems={totalCount}
                    perPage={TX_PAGE_SIZE}
                  />
                </Suspense>
              </>
            )}
          </div>
        </>
      )}

      {/* ── Tab: Verification Center ─────────────────────────────────────── */}
      {activeTab === 'verification' && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary text-sm">Pending verification codes</h2>
            {pendingCodeCount > 0 && (
              <span className="badge badge-error">{pendingCodeCount} active</span>
            )}
          </div>

          <Suspense fallback={
            <div className="space-y-3">
              {[1,2].map(i => (
                <div key={i} className="glass-card p-4 animate-pulse space-y-2">
                  <div className="h-4 bg-sac-green/8 rounded w-40" />
                  <div className="h-8 bg-sac-green/6 rounded" />
                </div>
              ))}
            </div>
          }>
            <VerificationCenter />
          </Suspense>
        </>
      )}

      {/* ── Security info ─────────────────────────────────────────────────── */}
      <div className="mt-6 glass-card p-4 space-y-3">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
          Verification tiers
        </p>
        <TierThresholdLegend />
        <div className="pt-2 border-t border-sac-green/8 space-y-1.5">
          {[
            'Every payment requires a cryptographic verification code',
            'Codes expire after 15 minutes — request a new one if needed',
            'All transactions are recorded with a forensic audit trail',
          ].map(item => (
            <p key={item} className="text-xs text-text-secondary flex items-start gap-2">
              <span className="text-status-success shrink-0 mt-px">✓</span>
              {item}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
