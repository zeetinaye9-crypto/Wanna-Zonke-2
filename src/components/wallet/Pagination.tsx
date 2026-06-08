'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'

interface PaginationProps {
  page: number
  totalPages: number
  totalItems: number
  perPage: number
}

export function Pagination({ page, totalPages, totalItems, perPage }: PaginationProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (totalPages <= 1) return null

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  const start = (page - 1) * perPage + 1
  const end   = Math.min(page * perPage, totalItems)

  // Build visible page numbers (show max 5 around current page)
  const pages: (number | '…')[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push('…')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i)
    }
    if (page < totalPages - 2) pages.push('…')
    pages.push(totalPages)
  }

  return (
    <div className="flex items-center justify-between py-3 px-4 border-t border-sac-green/8">
      {/* Range label */}
      <p className="text-xs text-text-secondary">
        {start}–{end} of {totalItems}
      </p>

      {/* Page buttons */}
      <div className="flex items-center gap-1">
        {/* Prev */}
        <button
          onClick={() => goToPage(page - 1)}
          disabled={page === 1}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary
                     hover:bg-sac-green/8 hover:text-sac-green transition-colors
                     disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Previous page"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`ellipsis-${i}`} className="w-8 text-center text-xs text-text-secondary">…</span>
          ) : (
            <button
              key={p}
              onClick={() => goToPage(p)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all
                ${p === page
                  ? 'bg-sac-green text-white shadow-sm'
                  : 'text-text-secondary hover:bg-sac-green/8 hover:text-sac-green'}`}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <button
          onClick={() => goToPage(page + 1)}
          disabled={page === totalPages}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary
                     hover:bg-sac-green/8 hover:text-sac-green transition-colors
                     disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Next page"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  )
}
