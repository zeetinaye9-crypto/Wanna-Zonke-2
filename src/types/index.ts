import type { UserRole } from '@prisma/client'

// ── Auth session shape returned by middleware ─────────────────────────────────
export interface SessionUser {
  id: string
  email: string
  role: UserRole
  full_name: string
  is_verified: boolean
}

// ── Role-based route guards ───────────────────────────────────────────────────
export type ProtectedRole = Exclude<UserRole, 'ADMIN'>

export const ROLE_ROUTES: Record<UserRole, string> = {
  STUDENT:    '/dashboard/student',
  LANDOWNER:  '/dashboard/landowner',
  INVESTOR:   '/dashboard/investor',
  PROVIDER:   '/dashboard/provider',
  WHOLESALER: '/dashboard/wholesaler',
  ADMIN:      '/dashboard/admin',
}

// ── Property response shapes (sensitive fields conditionally included) ────────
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
  // Address/GPS/landlord contact omitted intentionally
}

export interface FullProperty extends PublicProperty {
  address: string
  gps_lat: number
  gps_lng: number
  landlord_phone: string
  landlord_email: string | null
}

// ── Wallet types ──────────────────────────────────────────────────────────────
export interface WalletBalance {
  balance: number
  pending_holds: number  // Sum of JOINED/LOCKED inquiry commitments
  available: number       // balance - pending_holds
}

export interface ForensicCodePayload {
  code: string           // Plaintext — shown to user once, then discarded
  tier: 1 | 2 | 3
  expires_at: string     // ISO — codes expire after 15 minutes
}

// ── Collective inquiry types ──────────────────────────────────────────────────
export interface CosmeticsDetails {
  product: string
  category: string
  quantity_per_person: number
  target_price_usd?: number
}

export interface GroomingDetails {
  service_type: 'haircut' | 'braiding' | 'knotless' | 'nails' | 'lashes'
  location_preference: 'on-campus' | 'off-campus'
  preferred_date_range: {
    from: string  // ISO date
    to: string
  }
}

export type InquiryDetails = CosmeticsDetails | GroomingDetails

// ── Investment ROI tracking ───────────────────────────────────────────────────
export interface ROIProgress {
  proposal_id: string
  funding_goal: number
  current_funding: number
  wanna_zonke_commitment: number
  funding_percent: number          // (current / goal) * 100
  investor_share_percent: number   // 25% until ROI achieved, then ≥60%
  projected_roi_percent: number
  status: string
}

// ── Service provider evaluation aggregation ───────────────────────────────────
export interface EvaluationAggregate {
  provider_id: string
  client_satisfaction_avg: number
  peer_consistency_score: number
  external_viewer_avg: number
  overall_score: number            // Weighted average across all three
  total_evaluations: number
  passes_threshold: boolean
}

// ── API response wrapper ──────────────────────────────────────────────────────
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}
