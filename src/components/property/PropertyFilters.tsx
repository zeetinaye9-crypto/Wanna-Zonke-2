'use client'

import { useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AMENITY_META, PROPERTY_TYPE_LABELS } from '@/lib/platform'

const PRICE_RANGES = [
  { label: 'Any price',  min: '',    max: '' },
  { label: 'Under $50', min: '',    max: '50' },
  { label: '$50–$100',  min: '50',  max: '100' },
  { label: '$100–$150', min: '100', max: '150' },
  { label: '$150–$200', min: '150', max: '200' },
  { label: '$200+',     min: '200', max: '' },
]

export function PropertyFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [priceRange, setPriceRange] = useState(
    () => PRICE_RANGES.find(r => r.min === (searchParams.get('minRent') ?? '') && r.max === (searchParams.get('maxRent') ?? '')) ?? PRICE_RANGES[0]
  )
  const [propertyType, setPropertyType] = useState(searchParams.get('type') ?? '')
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    () => searchParams.get('amenities')?.split(',').filter(Boolean) ?? []
  )
  const [isOpen, setIsOpen] = useState(false)

  const activeCount = [
    priceRange !== PRICE_RANGES[0],
    !!propertyType,
    selectedAmenities.length > 0,
  ].filter(Boolean).length

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams()
    if (priceRange.min) params.set('minRent', priceRange.min)
    if (priceRange.max) params.set('maxRent', priceRange.max)
    if (propertyType)   params.set('type', propertyType)
    if (selectedAmenities.length > 0) params.set('amenities', selectedAmenities.join(','))
    router.push(`/housing?${params.toString()}`)
    setIsOpen(false)
  }, [priceRange, propertyType, selectedAmenities, router])

  const clearFilters = useCallback(() => {
    setPriceRange(PRICE_RANGES[0])
    setPropertyType('')
    setSelectedAmenities([])
    router.push('/housing')
    setIsOpen(false)
  }, [router])

  const toggleAmenity = (key: string) => {
    setSelectedAmenities(prev =>
      prev.includes(key) ? prev.filter(a => a !== key) : [...prev, key]
    )
  }

  return (
    <div className="relative">
      {/* Filter trigger */}
      <button
        onClick={() => setIsOpen(v => !v)}
        className="flex items-center gap-2 btn-secondary text-sm"
        aria-expanded={isOpen}
        aria-controls="filter-panel"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
        </svg>
        Filters
        {activeCount > 0 && (
          <span className="bg-sac-green text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
            {activeCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          <div
            id="filter-panel"
            className="absolute left-0 top-full mt-2 z-50 w-80 glass-panel rounded-2xl p-5 animate-fade-in"
          >
            {/* Price range */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Monthly rent
              </p>
              <div className="flex flex-wrap gap-2">
                {PRICE_RANGES.map(range => (
                  <button
                    key={range.label}
                    onClick={() => setPriceRange(range)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all
                      ${priceRange.label === range.label
                        ? 'bg-sac-green text-white'
                        : 'bg-sac-green/8 text-text-primary hover:bg-sac-green/15'}`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Property type */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Property type
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setPropertyType('')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all
                    ${!propertyType ? 'bg-sac-green text-white' : 'bg-sac-green/8 text-text-primary hover:bg-sac-green/15'}`}
                >
                  Any type
                </button>
                {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setPropertyType(key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all
                      ${propertyType === key ? 'bg-sac-green text-white' : 'bg-sac-green/8 text-text-primary hover:bg-sac-green/15'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amenities */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Must include
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(AMENITY_META).map(([key, meta]) => {
                  const selected = selectedAmenities.includes(key)
                  return (
                    <button
                      key={key}
                      onClick={() => toggleAmenity(key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all
                        ${selected ? 'bg-sac-green text-white' : 'bg-sac-green/8 text-text-primary hover:bg-sac-green/15'}`}
                    >
                      <span role="img" aria-hidden>{meta.icon}</span>
                      {meta.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-3 border-t border-sac-green/10">
              <button onClick={clearFilters} className="btn-ghost flex-1 text-sm">
                Clear all
              </button>
              <button onClick={applyFilters} className="btn-primary flex-1 text-sm">
                Apply filters
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
