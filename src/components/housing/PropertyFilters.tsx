'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback, useState } from 'react'
import { AMENITY_META, PROPERTY_TYPE_LABELS } from '@/lib/platform'

const PROPERTY_TYPES = Object.entries(PROPERTY_TYPE_LABELS)
const AMENITY_OPTIONS = Object.entries(AMENITY_META)

const PRICE_PRESETS = [
  { label: 'Any', min: '', max: '' },
  { label: 'Under $80', min: '', max: '80' },
  { label: '$80–$120', min: '80', max: '120' },
  { label: '$120–$200', min: '120', max: '200' },
  { label: '$200+', min: '200', max: '' },
]

interface FiltersState {
  minRent: string
  maxRent: string
  type: string
  amenities: string[]
  status: string
}

export function PropertyFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [open, setOpen] = useState(false)
  const [filters, setFilters] = useState<FiltersState>({
    minRent:   searchParams.get('minRent')   ?? '',
    maxRent:   searchParams.get('maxRent')   ?? '',
    type:      searchParams.get('type')      ?? '',
    amenities: searchParams.get('amenities')?.split(',').filter(Boolean) ?? [],
    status:    searchParams.get('status')    ?? 'AVAILABLE',
  })

  const activeCount = [
    filters.minRent || filters.maxRent,
    filters.type,
    filters.amenities.length > 0,
    filters.status !== 'AVAILABLE',
  ].filter(Boolean).length

  const applyFilters = useCallback((f: FiltersState) => {
    const params = new URLSearchParams()
    if (f.minRent)           params.set('minRent', f.minRent)
    if (f.maxRent)           params.set('maxRent', f.maxRent)
    if (f.type)              params.set('type', f.type)
    if (f.amenities.length)  params.set('amenities', f.amenities.join(','))
    if (f.status !== 'AVAILABLE') params.set('status', f.status)
    params.set('page', '1')
    router.push(`${pathname}?${params.toString()}`)
    setOpen(false)
  }, [router, pathname])

  const toggle = (key: keyof FiltersState, val: string) => {
    setFilters(prev => {
      if (key === 'amenities') {
        const list = prev.amenities.includes(val)
          ? prev.amenities.filter(a => a !== val)
          : [...prev.amenities, val]
        return { ...prev, amenities: list }
      }
      return { ...prev, [key]: (prev as unknown as Record<string, unknown>)[key as string] === val ? '' : val }
    })
  }

  const reset = () => {
    const fresh: FiltersState = { minRent: '', maxRent: '', type: '', amenities: [], status: 'AVAILABLE' }
    setFilters(fresh)
    applyFilters(fresh)
  }

  return (
    <div className="relative">
      {/* Filter trigger bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Price presets — visible on md+ */}
        <div className="hidden md:flex items-center gap-1">
          {PRICE_PRESETS.map(p => {
            const active = filters.minRent === p.min && filters.maxRent === p.max && p.label !== 'Any'
            return (
              <button
                key={p.label}
                onClick={() => {
                  const f = { ...filters, minRent: p.min, maxRent: p.max }
                  setFilters(f)
                  applyFilters(f)
                }}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all min-h-touch
                  ${active
                    ? 'bg-sac-green text-white border-sac-green'
                    : 'bg-white/60 text-text-secondary border-sac-green/15 hover:border-sac-green/30 hover:text-text-primary'}`}
              >
                {p.label}
              </button>
            )
          })}
        </div>

        {/* Type quick-select — visible on lg+ */}
        <div className="hidden lg:flex items-center gap-1">
          {PROPERTY_TYPES.map(([val, label]) => (
            <button
              key={val}
              onClick={() => {
                const f = { ...filters, type: filters.type === val ? '' : val }
                setFilters(f)
                applyFilters(f)
              }}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all min-h-touch
                ${filters.type === val
                  ? 'bg-sac-green text-white border-sac-green'
                  : 'bg-white/60 text-text-secondary border-sac-green/15 hover:border-sac-green/30'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* All filters button */}
        <button
          onClick={() => setOpen(v => !v)}
          className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border
            min-h-touch transition-all
            ${open || activeCount > 0
              ? 'bg-sac-green text-white border-sac-green'
              : 'bg-white/60 text-text-primary border-sac-green/15 hover:border-sac-green/30'}`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
          </svg>
          Filters
          {activeCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-white/30 text-[10px] font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>

        {activeCount > 0 && (
          <button onClick={reset} className="text-xs text-status-error hover:underline min-h-touch flex items-center">
            Clear all
          </button>
        )}
      </div>

      {/* Expanded filter panel */}
      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-2 z-30 w-full max-w-lg glass-panel rounded-2xl p-5 shadow-glass-panel animate-fade-in">
            <div className="grid sm:grid-cols-2 gap-6">
              {/* Price range */}
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Price range</p>
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="number"
                    placeholder="Min $"
                    value={filters.minRent}
                    onChange={e => setFilters(f => ({ ...f, minRent: e.target.value }))}
                    className="input text-sm py-1.5"
                    min="0"
                  />
                  <span className="text-text-secondary shrink-0">–</span>
                  <input
                    type="number"
                    placeholder="Max $"
                    value={filters.maxRent}
                    onChange={e => setFilters(f => ({ ...f, maxRent: e.target.value }))}
                    className="input text-sm py-1.5"
                    min="0"
                  />
                </div>
                {/* Quick presets */}
                <div className="flex flex-wrap gap-1">
                  {PRICE_PRESETS.slice(1).map(p => (
                    <button
                      key={p.label}
                      onClick={() => setFilters(f => ({ ...f, minRent: p.min, maxRent: p.max }))}
                      className={`text-[11px] px-2 py-1 rounded-full border transition-all
                        ${filters.minRent === p.min && filters.maxRent === p.max
                          ? 'bg-sac-green text-white border-sac-green'
                          : 'bg-white/50 text-text-secondary border-sac-green/15'}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Property type */}
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Property type</p>
                <div className="space-y-1.5">
                  {PROPERTY_TYPES.map(([val, label]) => (
                    <label key={val} className="flex items-center gap-2.5 cursor-pointer group">
                      <div
                        onClick={() => toggle('type', val)}
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all
                          ${filters.type === val
                            ? 'bg-sac-green border-sac-green'
                            : 'border-sac-green/25 group-hover:border-sac-green/50'}`}
                      >
                        {filters.type === val && (
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                      <span className="text-sm text-text-primary">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Amenities */}
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITY_OPTIONS.map(([key, meta]) => (
                    <button
                      key={key}
                      onClick={() => toggle('amenities', key)}
                      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all
                        ${filters.amenities.includes(key)
                          ? 'bg-sac-green text-white border-sac-green'
                          : 'bg-white/50 text-text-primary border-sac-green/15 hover:border-sac-green/30'}`}
                    >
                      {meta.icon} {meta.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">Availability</p>
                <div className="flex gap-2">
                  {[['AVAILABLE', 'Available'], ['all', 'All listings']].map(([val, label]) => (
                    <button
                      key={val}
                      onClick={() => setFilters(f => ({ ...f, status: val }))}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all
                        ${filters.status === val
                          ? 'bg-sac-green text-white border-sac-green'
                          : 'bg-white/50 text-text-secondary border-sac-green/15'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-4 border-t border-sac-green/10">
              <button onClick={reset} className="btn-ghost text-sm flex-1">Reset</button>
              <button onClick={() => applyFilters(filters)} className="btn-primary text-sm flex-1">
                Apply filters
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
