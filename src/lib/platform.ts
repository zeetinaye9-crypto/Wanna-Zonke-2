/**
 * Platform Settings
 * In production these come from the DB (admin-configurable).
 * Env vars act as defaults until Admin panel writes them to DB.
 */

export interface PlatformSettings {
  bookingFeeBase: number       // USD — e.g. 10
  bookingFeeMaxDiscountPct: number  // e.g. 30 → means max 30% off base
  bookingFeeFloor: number      // USD minimum — e.g. 7
  maxBookingMonths: number     // e.g. 12
  groomingMinParticipants: number
  cosmeticsMinParticipants: number
  providerTestClients: number
  providerPassThreshold: number
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  bookingFeeBase:           Number(process.env.PLATFORM_BOOKING_FEE_BASE)            || 10,
  bookingFeeMaxDiscountPct: Number(process.env.PLATFORM_BOOKING_FEE_MAX_DISCOUNT)    || 30,
  bookingFeeFloor:          Number(process.env.PLATFORM_BOOKING_FEE_FLOOR)           || 7,
  maxBookingMonths:         Number(process.env.PLATFORM_MAX_BOOKING_MONTHS)          || 12,
  groomingMinParticipants:  Number(process.env.PLATFORM_GROOMING_MIN_PARTICIPANTS)   || 5,
  cosmeticsMinParticipants: Number(process.env.PLATFORM_COSMETICS_MIN_PARTICIPANTS)  || 20,
  providerTestClients:      Number(process.env.PLATFORM_PROVIDER_TEST_CLIENTS)       || 5,
  providerPassThreshold:    Number(process.env.PLATFORM_PROVIDER_PASS_THRESHOLD)     || 4.0,
}

/**
 * Calculates the booking fee to charge a student.
 * Algorithm: apply max discount, but never go below the floor.
 *
 * e.g. base=$10, maxDiscount=30%, floor=$7
 *   → discounted = 10 * (1 - 0.30) = $7.00 → exactly at floor
 *   → if floor were $8, result = $8
 */
export function calculateBookingFee(settings: PlatformSettings = DEFAULT_SETTINGS): {
  fee: number
  base: number
  discountApplied: number
  discountPct: number
} {
  const { bookingFeeBase, bookingFeeMaxDiscountPct, bookingFeeFloor } = settings
  const discounted = bookingFeeBase * (1 - bookingFeeMaxDiscountPct / 100)
  const fee = Math.max(discounted, bookingFeeFloor)
  const discountApplied = bookingFeeBase - fee
  const discountPct = Math.round((discountApplied / bookingFeeBase) * 100)
  return { fee, base: bookingFeeBase, discountApplied, discountPct }
}

/**
 * Refund eligibility check — implements the 24-hour cooling-off rule.
 * Returns the refund status and reason.
 */
export function checkRefundEligibility(
  bookingCreatedAt: Date,
  reason?: 'landlord_cancel' | 'misrepresentation' | 'uninhabitable' | 'cooling_off'
): {
  eligible: boolean
  reason: string
  refundType: 'full' | 'none'
} {
  const hoursSinceBooking = (Date.now() - bookingCreatedAt.getTime()) / 3_600_000

  // Exception reasons always get full refund regardless of timing
  if (reason === 'landlord_cancel') {
    return { eligible: true, reason: 'Landlord cancelled — full refund guaranteed', refundType: 'full' }
  }
  if (reason === 'misrepresentation') {
    return { eligible: true, reason: 'Property misrepresented — full refund guaranteed', refundType: 'full' }
  }
  if (reason === 'uninhabitable') {
    return { eligible: true, reason: 'Uninhabitable on move-in — refund within 48h of move-in', refundType: 'full' }
  }

  // Standard cooling-off: 24 hours
  if (hoursSinceBooking <= 24) {
    return {
      eligible: true,
      reason: `Within 24-hour cooling-off period (${Math.round(24 - hoursSinceBooking)}h remaining)`,
      refundType: 'full',
    }
  }

  const hoursOver = Math.round(hoursSinceBooking - 24)
  return {
    eligible: false,
    reason: `24-hour cooling-off period expired ${hoursOver}h ago. Booking fee is non-refundable.`,
    refundType: 'none',
  }
}

/** Validate a reservation duration against platform max */
export function validateDuration(months: number, settings: PlatformSettings = DEFAULT_SETTINGS): {
  valid: boolean
  message?: string
} {
  if (months < 1) return { valid: false, message: 'Minimum reservation is 1 month.' }
  if (months > settings.maxBookingMonths) {
    return {
      valid: false,
      message: `Maximum reservation period is ${settings.maxBookingMonths} months. Please adjust your dates.`,
    }
  }
  return { valid: true }
}

/** Property amenity metadata */
export const AMENITY_META: Record<string, { label: string; icon: string }> = {
  wifi:        { label: 'WiFi',        icon: '📶' },
  water:       { label: 'Water',       icon: '💧' },
  electricity: { label: 'Electricity', icon: '⚡' },
  security:    { label: 'Security',    icon: '🔒' },
  parking:     { label: 'Parking',     icon: '🚗' },
  furnished:   { label: 'Furnished',   icon: '🛋️' },
}

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  HOUSE:       'House',
  APARTMENT:   'Apartment',
  COTTAGE:     'Cottage',
  HOSTEL_ROOM: 'Hostel Room',
  SHARED:      'Shared Room',
}
