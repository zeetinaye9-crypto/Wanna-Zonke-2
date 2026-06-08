import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { PropertyCard, type PropertyCardData } from '@/components/property/PropertyCard'
import { PropertyFilters } from '@/components/property/PropertyFilters'
import { PROPERTY_TYPE_LABELS } from '@/lib/platform'

export const metadata: Metadata = {
  title: 'Student Housing — Wanna Zonke',
  description: 'Browse verified student housing near your university in Zimbabwe.',
}

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: {
    minRent?: string
    maxRent?: string
    type?: string
    amenities?: string
    page?: string
  }
}

async function getProperties(searchParams: PageProps['searchParams']) {
  const params = new URLSearchParams()
  if (searchParams.minRent)   params.set('minRent', searchParams.minRent)
  if (searchParams.maxRent)   params.set('maxRent', searchParams.maxRent)
  if (searchParams.type)      params.set('type', searchParams.type)
  if (searchParams.amenities) params.set('amenities', searchParams.amenities)
  if (searchParams.page)      params.set('page', searchParams.page)
  params.set('limit', '12')

  const where: Record<string, unknown> = { verification_status: 'VERIFIED' }

  if (searchParams.type)      where.property_type = searchParams.type
  if (searchParams.minRent || searchParams.maxRent) {
    where.monthly_rent = {} as Record<string, number>
    if (searchParams.minRent) (where.monthly_rent as Record<string, number>).gte = Number(searchParams.minRent)
    if (searchParams.maxRent) (where.monthly_rent as Record<string, number>).lte = Number(searchParams.maxRent)
  }
  const amenityList = searchParams.amenities?.split(',').filter(Boolean) ?? []
  if (amenityList.length > 0) where.amenities = { hasEvery: amenityList }

  const page   = Math.max(1, Number(searchParams.page ?? 1))
  const limit  = 12

  const [properties, total] = await Promise.all([
    prisma.property.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, title: true, description: true, property_type: true,
        monthly_rent: true, amenities: true, house_rules: true, photos: true,
        verified: true, status: true, seeking_investment: true,
      },
    }),
    prisma.property.count({ where }),
  ])

  return {
    properties: properties.map(p => ({ ...p, monthly_rent: Number(p.monthly_rent) })) as PropertyCardData[],
    total,
    page,
    totalPages: Math.ceil(total / limit),
  }
}

export default async function HousingPage({ searchParams }: PageProps) {
  const { properties, total, page, totalPages } = await getProperties(searchParams)

  // Build active filter summary
  const activeFilters: string[] = []
  if (searchParams.type) activeFilters.push(PROPERTY_TYPE_LABELS[searchParams.type] ?? searchParams.type)
  if (searchParams.minRent || searchParams.maxRent) {
    const min = searchParams.minRent ? `$${searchParams.minRent}` : ''
    const max = searchParams.maxRent ? `$${searchParams.maxRent}` : ''
    activeFilters.push(min && max ? `${min}–${max}` : min ? `${min}+` : `Under ${max}`)
  }
  if (searchParams.amenities) {
    activeFilters.push(...searchParams.amenities.split(',').filter(Boolean))
  }

  return (
    <div className="min-h-screen gradient-page">
      {/* Hero header */}
      <div className="gradient-hero text-white px-4 pt-12 pb-16 md:px-8">
        <div className="max-w-4xl mx-auto">
          <p className="text-sac-gold text-sm font-semibold tracking-wide uppercase mb-2">
            Student Housing
          </p>
          <h1 className="text-3xl md:text-4xl font-bold mb-3 text-balance">
            Find your perfect room
          </h1>
          <p className="text-white/70 text-sm md:text-base">
            {total} verified propert{total !== 1 ? 'ies' : 'y'} near Zimbabwean universities.
            All listings admin-verified.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-8 -mt-6 pb-12">
        {/* Filter bar */}
        <div className="glass-panel rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3">
          <Suspense fallback={<div className="w-24 h-9 bg-sac-green/10 rounded-xl animate-pulse" />}>
            <PropertyFilters />
          </Suspense>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeFilters.map(f => (
                <span key={f} className="badge badge-green text-xs">
                  {f}
                </span>
              ))}
              <Link
                href="/housing"
                className="text-xs text-status-error hover:underline font-medium"
              >
                Clear all
              </Link>
            </div>
          )}

          <div className="ml-auto text-xs text-text-secondary">
            {total} result{total !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Property grid */}
        {properties.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-sac-green/10 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-sac-green/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-text-primary mb-2">No properties found</h2>
            <p className="text-text-secondary text-sm mb-5">
              Try adjusting your filters to see more results.
            </p>
            <Link href="/housing" className="btn-primary">Clear filters</Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
              {properties.map(property => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                {page > 1 && (
                  <PaginationLink
                    href={buildPageUrl(searchParams, page - 1)}
                    label="← Previous"
                  />
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => Math.abs(p - page) <= 2)
                  .map(p => (
                    <PaginationLink
                      key={p}
                      href={buildPageUrl(searchParams, p)}
                      label={String(p)}
                      active={p === page}
                    />
                  ))}
                {page < totalPages && (
                  <PaginationLink
                    href={buildPageUrl(searchParams, page + 1)}
                    label="Next →"
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function PaginationLink({ href, label, active }: { href: string; label: string; active?: boolean }) {
  return (
    <Link
      href={href}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all min-h-touch flex items-center
        ${active
          ? 'bg-sac-green text-white shadow-green-glow'
          : 'glass-card hover:border-sac-green/30 text-text-primary'}`}
    >
      {label}
    </Link>
  )
}

function buildPageUrl(searchParams: PageProps['searchParams'], p: number): string {
  const params = new URLSearchParams()
  if (searchParams.minRent)   params.set('minRent', searchParams.minRent)
  if (searchParams.maxRent)   params.set('maxRent', searchParams.maxRent)
  if (searchParams.type)      params.set('type', searchParams.type)
  if (searchParams.amenities) params.set('amenities', searchParams.amenities)
  params.set('page', String(p))
  return `/housing?${params.toString()}`
}
