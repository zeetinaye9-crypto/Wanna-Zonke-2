import Link from 'next/link'
import { PhotoCarousel } from './PhotoCarousel'
import { AmenitiesDisplay } from './AmenitiesDisplay'
import { Badge } from '@/components/ui/Badge'
import { PROPERTY_TYPE_LABELS } from '@/lib/platform'

export interface PropertyCardData {
  id: string
  title: string
  description: string
  property_type: string
  monthly_rent: number
  amenities: string[]
  house_rules: string | null
  photos: string[]
  verified: boolean
  status: string
  seeking_investment: boolean
}

interface PropertyCardProps {
  property: PropertyCardData
}

const STATUS_BADGE: Record<string, 'success' | 'gold' | 'gray'> = {
  AVAILABLE:         'success',
  BOOKED:            'gray',
  UNDER_DEVELOPMENT: 'gold',
}

export function PropertyCard({ property }: PropertyCardProps) {
  const isAvailable = property.status === 'AVAILABLE'

  return (
    <Link
      href={`/housing/${property.id}`}
      className="glass-card flex flex-col overflow-hidden group hover:shadow-glass-panel
                 hover:-translate-y-0.5 transition-all duration-200 focus-visible:ring-2
                 focus-visible:ring-accent-green focus-visible:ring-offset-2"
      aria-label={`${property.title} — $${property.monthly_rent}/month`}
    >
      {/* Photo carousel */}
      <div className="relative">
        <PhotoCarousel photos={property.photos} title={property.title} variant="card" />

        {/* Status badge */}
        <div className="absolute top-3 left-3 z-20">
          <Badge variant={STATUS_BADGE[property.status] ?? 'gray'}>
            {property.status === 'AVAILABLE' ? 'Available' : property.status === 'BOOKED' ? 'Taken' : 'In Development'}
          </Badge>
        </div>

        {/* Investment opportunity badge */}
        {property.seeking_investment && (
          <div className="absolute top-3 right-12 z-20">
            <Badge variant="gold">💼 Investment</Badge>
          </div>
        )}

        {/* Verified checkmark */}
        {property.verified && (
          <div className="absolute bottom-10 right-3 z-20 bg-status-success rounded-full p-1 shadow-sm"
               title="Verified by Wanna Zonke">
            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        {/* Type + price */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-text-secondary font-medium">
              {PROPERTY_TYPE_LABELS[property.property_type] ?? property.property_type}
            </p>
            <h3 className="font-semibold text-text-primary text-sm leading-snug line-clamp-2 group-hover:text-sac-green transition-colors">
              {property.title}
            </h3>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-lg font-bold text-sac-green leading-tight">
              ${property.monthly_rent.toFixed(0)}
            </p>
            <p className="text-[10px] text-text-secondary">/month</p>
          </div>
        </div>

        {/* Description excerpt */}
        <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
          {property.description}
        </p>

        {/* Amenities */}
        <AmenitiesDisplay amenities={property.amenities} variant="compact" />

        {/* House rules excerpt */}
        {property.house_rules && (
          <p className="text-[11px] text-text-secondary line-clamp-1 border-t border-sac-green/8 pt-2">
            <span className="font-medium">Rules: </span>{property.house_rules}
          </p>
        )}

        {/* CTA */}
        <div className="mt-auto pt-1">
          {isAvailable ? (
            <span className="w-full btn-primary text-xs py-2 flex items-center justify-center gap-1.5">
              View details
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </span>
          ) : (
            <span className="w-full flex items-center justify-center gap-1.5 text-xs text-text-secondary py-2 border border-sac-green/10 rounded-xl">
              Not available
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
