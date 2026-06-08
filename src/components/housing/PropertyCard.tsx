'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { AMENITY_META, PROPERTY_TYPE_LABELS } from '@/lib/platform'

export interface PublicProperty {
  id: string
  title: string
  description: string
  property_type: string
  monthly_rent: number
  amenities: string[]
  house_rules: string | null
  photos: string[]
  verified: boolean
  verification_status: string
  seeking_investment: boolean
  status: string
  created_at: string
}

interface PropertyCardProps {
  property: PublicProperty
  /** Compact mode for search result grids */
  compact?: boolean
}

// Fallback gradient when no photos
const PHOTO_PLACEHOLDER = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%23043927' opacity='.08'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='48' fill='%23043927' opacity='.2'%3E🏠%3C/text%3E%3C/svg%3E`

export function PropertyCard({ property, compact = false }: PropertyCardProps) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const photos = property.photos.length > 0 ? property.photos : [PHOTO_PLACEHOLDER]
  const canPrev = photoIdx > 0
  const canNext = photoIdx < photos.length - 1

  return (
    <Link
      href={`/housing/${property.id}`}
      className="group glass-card overflow-hidden flex flex-col hover:shadow-glass-panel
                 hover:border-sac-green/20 transition-all duration-200 focus-visible:ring-2
                 focus-visible:ring-accent-green"
      aria-label={`View ${property.title}`}
    >
      {/* Photo carousel */}
      <div className={`relative overflow-hidden bg-sac-green/5 ${compact ? 'h-44' : 'h-52 sm:h-56'}`}>
        {/* Current photo */}
        <div className="absolute inset-0">
          {photos[photoIdx].startsWith('data:') ? (
            <div className="w-full h-full flex items-center justify-center bg-sac-green/5">
              <span className="text-5xl">🏠</span>
            </div>
          ) : (
            <Image
              src={photos[photoIdx]}
              alt={`${property.title} — photo ${photoIdx + 1}`}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          )}
        </div>

        {/* Carousel arrows (only show on hover & if multiple photos) */}
        {photos.length > 1 && (
          <>
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); if (canPrev) setPhotoIdx(i => i - 1) }}
              className={`absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full
                bg-white/80 backdrop-blur-sm flex items-center justify-center
                opacity-0 group-hover:opacity-100 transition-opacity shadow-sm
                ${!canPrev ? 'pointer-events-none !opacity-0' : ''}`}
              aria-label="Previous photo"
            >
              <svg className="w-3.5 h-3.5 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={e => { e.preventDefault(); e.stopPropagation(); if (canNext) setPhotoIdx(i => i + 1) }}
              className={`absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full
                bg-white/80 backdrop-blur-sm flex items-center justify-center
                opacity-0 group-hover:opacity-100 transition-opacity shadow-sm
                ${!canNext ? 'pointer-events-none !opacity-0' : ''}`}
              aria-label="Next photo"
            >
              <svg className="w-3.5 h-3.5 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {/* Dot indicators */}
        {photos.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {photos.map((_, i) => (
              <button
                key={i}
                onClick={e => { e.preventDefault(); e.stopPropagation(); setPhotoIdx(i) }}
                className={`rounded-full transition-all ${i === photoIdx ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/50'}`}
                aria-label={`Photo ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Badges overlay */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {property.verified && (
            <span className="badge badge-green text-[10px] bg-status-success/90 text-white backdrop-blur-sm">
              ✓ Verified
            </span>
          )}
          {property.seeking_investment && (
            <span className="badge text-[10px] bg-sac-gold/90 text-sac-green-900 backdrop-blur-sm">
              📈 Investment
            </span>
          )}
        </div>

        {/* Status overlay for non-available */}
        {property.status !== 'AVAILABLE' && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
            <span className="text-white font-bold text-sm tracking-wide uppercase">
              {property.status === 'BOOKED' ? 'Booked' : 'Unavailable'}
            </span>
          </div>
        )}

        {/* Type chip — bottom right */}
        <div className="absolute bottom-2 right-2">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/40 text-white backdrop-blur-sm">
            {PROPERTY_TYPE_LABELS[property.property_type] ?? property.property_type}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col flex-1 gap-2">
        {/* Title + rent */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-text-primary text-sm leading-snug line-clamp-2 flex-1">
            {property.title}
          </h3>
          <div className="shrink-0 text-right">
            <span className="text-lg font-bold text-sac-green">${property.monthly_rent}</span>
            <span className="text-xs text-text-secondary">/mo</span>
          </div>
        </div>

        {/* Description */}
        {!compact && (
          <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
            {property.description}
          </p>
        )}

        {/* Amenities */}
        <div className="flex flex-wrap gap-1 mt-auto pt-1">
          {property.amenities.slice(0, compact ? 3 : 5).map(a => {
            const meta = AMENITY_META[a]
            return meta ? (
              <span key={a} className="inline-flex items-center gap-1 text-[10px] font-medium
                                       bg-sac-green/6 text-sac-green px-2 py-0.5 rounded-full">
                {meta.icon} {meta.label}
              </span>
            ) : null
          })}
          {property.amenities.length > (compact ? 3 : 5) && (
            <span className="text-[10px] text-text-secondary self-center">
              +{property.amenities.length - (compact ? 3 : 5)} more
            </span>
          )}
        </div>

        {/* CTA arrow */}
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-text-secondary">
            {property.status === 'AVAILABLE' ? 'Available now' : property.status.toLowerCase()}
          </span>
          <span className="text-xs font-semibold text-sac-green flex items-center gap-1
                           opacity-0 group-hover:opacity-100 transition-opacity">
            View details
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}
