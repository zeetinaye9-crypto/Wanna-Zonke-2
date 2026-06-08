/**
 * Relation types for Prisma include queries.
 * Use these instead of inline import() type syntax which breaks webpack.
 */
import type {
  User, StudentProfile, LandownerProfile, InvestorProfile,
  ProviderProfile, WholesalerProfile, AdminProfile,
  Property, Booking, InvestmentProposal, Investment,
  CollectiveInquiry, InquiryParticipant, ServiceProviderEvaluation,
  Transaction, Notification, Dispute,
} from '@prisma/client'

export type BookingWithProperty = Booking & {
  property: Pick<Property, 'id' | 'title' | 'property_type' | 'monthly_rent' | 'photos' | 'status'>
}

export type StudentProfileFull = StudentProfile & {
  user: User
  bookings: BookingWithProperty[]
  inquiry_participations: (InquiryParticipant & {
    inquiry: Pick<CollectiveInquiry, 'title' | 'current_participants' | 'threshold_participants' | 'deadline' | 'status'>
  })[]
}

export type LandownerProfileFull = LandownerProfile & {
  user: User
  properties: (Property & { bookings: Pick<Booking, 'id'>[] })[]
  investment_proposals: (InvestmentProposal & { property: Pick<Property, 'title'> })[]
}

export type InvestorProfileFull = InvestorProfile & {
  user: User
  investments: (Investment & {
    proposal: InvestmentProposal & {
      property: Pick<Property, 'title' | 'photos'>
    }
  })[]
}

export type ProviderProfileFull = ProviderProfile & {
  user: User
  evaluations: ServiceProviderEvaluation[]
  assigned_inquiries: CollectiveInquiry[]
}

export type WholesalerProfileFull = WholesalerProfile & {
  user: User
  assigned_inquiries: CollectiveInquiry[]
}

export type TransactionWithUser = Transaction & {
  user: Pick<User, 'full_name' | 'role'>
}

export type DisputeWithUsers = Dispute & {
  filer: Pick<User, 'full_name'>
  target: Pick<User, 'full_name'>
}

export type BookingFull = Booking & {
  property: Pick<Property, 'id' | 'title' | 'property_type' | 'monthly_rent' | 'photos'>
}

// Re-export all base types for convenience
export type {
  User, StudentProfile, LandownerProfile, InvestorProfile,
  ProviderProfile, WholesalerProfile, AdminProfile,
  Property, Booking, InvestmentProposal, Investment,
  CollectiveInquiry, InquiryParticipant, ServiceProviderEvaluation,
  Transaction, Notification, Dispute,
}
