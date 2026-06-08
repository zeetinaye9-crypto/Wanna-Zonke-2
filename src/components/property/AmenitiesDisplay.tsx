import { AMENITY_META } from '@/lib/platform'

interface AmenitiesDisplayProps {
  amenities: string[]
  variant?: 'compact' | 'full'
}

export function AmenitiesDisplay({ amenities, variant = 'compact' }: AmenitiesDisplayProps) {
  if (amenities.length === 0) return null

  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap gap-1.5" aria-label="Amenities">
        {amenities.map(a => {
          const meta = AMENITY_META[a]
          if (!meta) return null
          return (
            <span
              key={a}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sac-green/8 text-sac-green text-xs font-medium"
              title={meta.label}
            >
              <span role="img" aria-hidden>{meta.icon}</span>
              <span className="hidden sm:inline">{meta.label}</span>
            </span>
          )
        })}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-label="Amenities">
      {Object.entries(AMENITY_META).map(([key, meta]) => {
        const included = amenities.includes(key)
        return (
          <div
            key={key}
            className={`flex items-center gap-2.5 p-3 rounded-xl border transition-colors
              ${included
                ? 'bg-sac-green/5 border-sac-green/20 text-sac-green'
                : 'bg-gray-50 border-gray-100 text-gray-300'}`}
          >
            <span className={`text-lg ${!included && 'grayscale opacity-40'}`} role="img" aria-hidden>
              {meta.icon}
            </span>
            <span className="text-sm font-medium">{meta.label}</span>
            {included && (
              <svg className="w-4 h-4 ml-auto text-status-success" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        )
      })}
    </div>
  )
}
