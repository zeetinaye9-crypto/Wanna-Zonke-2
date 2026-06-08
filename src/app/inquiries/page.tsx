'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { InquiryCard, type InquiryCardData } from '@/components/inquiry/InquiryCard'

type TypeFilter = 'ALL' | 'COSMETICS' | 'GROOMING'
type SortKey    = 'newest' | 'closing'

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'ALL',       label: 'All'      },
  { value: 'COSMETICS', label: '💄 Cosmetics' },
  { value: 'GROOMING',  label: '✂️ Grooming'  },
]

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest',  label: 'Newest first'   },
  { value: 'closing', label: 'Closing soon'   },
]

export default function InquiriesPage() {
  const [inquiries, setInquiries] = useState<InquiryCardData[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')
  const [sort, setSort]           = useState<SortKey>('newest')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res  = await fetch('/api/inquiries?status=open')
        const data = await res.json()
        if (!res.ok) throw new Error(data.error ?? 'Failed to load inquiries')
        setInquiries(data.data)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Client-side filter + sort
  const displayed = useMemo(() => {
    let list = typeFilter === 'ALL'
      ? inquiries
      : inquiries.filter(i => i.type === typeFilter)

    list = [...list].sort((a, b) => {
      if (sort === 'newest')  return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
      if (sort === 'closing') return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      return 0
    })

    return list
  }, [inquiries, typeFilter, sort])

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Collective Inquiries</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Join group orders and grooming sessions with other students
          </p>
        </div>
        <Link href="/inquiries/new" className="btn-primary text-sm flex items-center gap-1.5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New inquiry
        </Link>
      </div>

      {/* Filter + sort bar */}
      <div className="flex items-center gap-3 flex-wrap mb-6">
        {/* Type filter — radio chips */}
        <div
          className="flex gap-1 bg-sac-green/6 p-1 rounded-xl"
          role="radiogroup"
          aria-label="Filter by type"
        >
          {TYPE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              role="radio"
              aria-checked={typeFilter === opt.value}
              onClick={() => setTypeFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                ${typeFilter === opt.value
                  ? 'bg-sac-green text-white shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-sac-green/8'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Sort dropdown */}
        <select
          value={sort}
          onChange={e => setSort(e.target.value as SortKey)}
          className="ml-auto text-xs font-medium border border-sac-green/15 rounded-xl
                     px-3 py-2 bg-white/70 text-text-primary outline-none
                     focus:border-sac-green/40 cursor-pointer"
          aria-label="Sort inquiries"
        >
          {SORT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-4 animate-pulse space-y-3">
              <div className="flex justify-between gap-2">
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-sac-green/8 rounded w-20" />
                  <div className="h-4 bg-sac-green/8 rounded w-full" />
                  <div className="h-3 bg-sac-green/6 rounded w-3/4" />
                </div>
                <div className="h-5 w-12 bg-sac-green/8 rounded" />
              </div>
              <div className="h-2.5 bg-sac-green/8 rounded-full" />
              <div className="flex justify-between">
                <div className="h-3 bg-sac-green/6 rounded w-24" />
                <div className="h-3 bg-sac-green/6 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="glass-card p-6 text-center">
          <p className="text-status-error text-sm mb-3">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && displayed.length === 0 && (
        <div className="glass-card p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-sac-green/8 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-sac-green/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-text-secondary font-medium text-sm">
            {typeFilter !== 'ALL'
              ? `No open ${typeFilter.toLowerCase()} inquiries right now.`
              : 'No open inquiries right now.'}
          </p>
          <p className="text-text-secondary text-xs mt-1">
            Be the first —{' '}
            <Link href="/inquiries/new" className="text-sac-green font-semibold hover:underline">
              create an inquiry
            </Link>
          </p>
        </div>
      )}

      {/* Grid */}
      {!loading && !error && displayed.length > 0 && (
        <>
          <p className="text-xs text-text-secondary mb-3">
            {displayed.length} open {typeFilter !== 'ALL' ? typeFilter.toLowerCase() : ''} {displayed.length === 1 ? 'inquiry' : 'inquiries'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayed.map(inq => (
              <InquiryCard key={inq.id} inquiry={inq} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
