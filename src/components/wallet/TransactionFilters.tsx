'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { TX_FILTER_TABS, type TxFilterKey } from '@/lib/wallet'

interface TransactionFiltersProps {
  activeFilter: TxFilterKey
  counts?: Partial<Record<TxFilterKey, number>>
}

export function TransactionFilters({ activeFilter, counts }: TransactionFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setFilter(key: TxFilterKey) {
    const params = new URLSearchParams(searchParams)
    params.set('filter', key)
    params.set('page', '1')  // Reset to page 1 on filter change
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex gap-1 bg-sac-green/6 p-1 rounded-xl" role="tablist">
      {TX_FILTER_TABS.map(tab => {
        const isActive = activeFilter === tab.key
        const count = counts?.[tab.key]
        return (
          <button
            key={tab.key}
            role="tab"
            aria-selected={isActive}
            onClick={() => setFilter(tab.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg
                        text-xs font-semibold transition-all duration-150
                        ${isActive
                          ? 'bg-sac-green text-white shadow-sm'
                          : 'text-text-secondary hover:text-text-primary hover:bg-sac-green/8'}`}
          >
            {tab.label}
            {count !== undefined && count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold
                ${isActive ? 'bg-white/20 text-white' : 'bg-sac-green/10 text-sac-green'}`}>
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
