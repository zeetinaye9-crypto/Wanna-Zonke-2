/**
 * WANNA ZONKE — Development Seed Data
 * Run with: npx prisma db seed
 *
 * Creates:
 *   - 1 Super Admin
 *   - 3 Students
 *   - 2 Landowners + their properties (1 with investment proposal)
 *   - 1 Investor
 *   - 2 Providers (1 verified, 1 in testing)
 *   - 1 Wholesaler
 *   - Sample bookings, inquiry, transactions, notifications
 */

import { PrismaClient, UserRole, PropertyType, BookingStatus, ProposalStatus,
         InquiryType, InquiryStatus, TestingStatus, TransactionType,
         TransactionStatus, PaymentMethod, NotificationType, DiscountType,
         AdminLevel, VerificationStatus, PropertyStatus, EvaluatorType } from '@prisma/client'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

const prisma = new PrismaClient()

// ── Helpers ───────────────────────────────────────────────────────────────────

function uuid() {
  return crypto.randomUUID()
}

async function hashPassword(password: string) {
  return bcrypt.hash(password, 12)
}

/** Generates a fake forensic code hash for seed transactions */
async function fakeForensicHash() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(12)
  let raw = ''
  for (const byte of bytes) raw += chars[byte % chars.length]
  const code = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
  return bcrypt.hash(code, 10)
}

// ── IDs (pre-defined so we can wire relationships) ────────────────────────────

const IDS = {
  // Users
  admin:       uuid(),
  student1:    uuid(),
  student2:    uuid(),
  student3:    uuid(),
  landowner1:  uuid(),
  landowner2:  uuid(),
  investor1:   uuid(),
  provider1:   uuid(),  // VERIFIED
  provider2:   uuid(),  // IN_TESTING
  wholesaler1: uuid(),

  // Properties
  prop1: uuid(),
  prop2: uuid(),
  prop3: uuid(),

  // Investment
  proposal1: uuid(),
  investment1: uuid(),

  // Inquiry
  inquiry1: uuid(),
}

// ── Main seed function ────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding Wanna Zonke development database...\n')

  const defaultPass = await hashPassword('WannaZonke2026!')

  // ── 1. ADMIN ────────────────────────────────────────────────────────────────
  console.log('👤 Creating admin...')
  await prisma.user.create({
    data: {
      id: IDS.admin,
      email: 'admin@wannazonke.co.zw',
      phone: '+263771000001',
      full_name: 'Tinashe Moyo',
      role: UserRole.ADMIN,
      password_hash: defaultPass,
      is_verified: true,
      admin_profile: {
        create: {
          admin_level: AdminLevel.SUPER_ADMIN,
          permissions: {
            canVerifyProperties: true,
            canVerifyProviders: true,
            canManageUsers: true,
            canResolveDisputes: true,
            canConfigurePlatform: true,
            canViewAuditLog: true,
            canManageInvestments: true,
          },
        },
      },
    },
  })

  // ── 2. STUDENTS ─────────────────────────────────────────────────────────────
  console.log('🎓 Creating students...')

  await prisma.user.create({
    data: {
      id: IDS.student1,
      email: 'chiedza@student.uz.ac.zw',
      phone: '+263772100001',
      full_name: 'Chiedza Nhamo',
      role: UserRole.STUDENT,
      university: 'University of Zimbabwe',
      password_hash: defaultPass,
      is_verified: true,
      student_profile: {
        create: {
          student_id_number: 'R2021001A',
          wallet_balance: 150.00,
          total_bookings: 1,
          joined_inquiries: 2,
        },
      },
    },
  })

  await prisma.user.create({
    data: {
      id: IDS.student2,
      email: 'farai@student.uz.ac.zw',
      phone: '+263772100002',
      full_name: 'Farai Dube',
      role: UserRole.STUDENT,
      university: 'University of Zimbabwe',
      password_hash: defaultPass,
      is_verified: true,
      student_profile: {
        create: {
          student_id_number: 'R2022015B',
          wallet_balance: 45.50,
          total_bookings: 0,
          joined_inquiries: 1,
        },
      },
    },
  })

  await prisma.user.create({
    data: {
      id: IDS.student3,
      email: 'rutendo@student.msu.ac.zw',
      phone: '+263772100003',
      full_name: 'Rutendo Chirisa',
      role: UserRole.STUDENT,
      university: 'Midlands State University',
      password_hash: defaultPass,
      is_verified: false,  // Not yet email-verified
      student_profile: {
        create: {
          wallet_balance: 0.00,
          total_bookings: 0,
          joined_inquiries: 0,
        },
      },
    },
  })

  // ── 3. LANDOWNERS ───────────────────────────────────────────────────────────
  console.log('🏠 Creating landowners...')

  await prisma.user.create({
    data: {
      id: IDS.landowner1,
      email: 'sekuru.banda@gmail.com',
      phone: '+263773200001',
      full_name: 'Herbert Banda',
      role: UserRole.LANDOWNER,
      password_hash: defaultPass,
      is_verified: true,
      landowner_profile: {
        create: {
          id_number: '63-123456A00',
          total_properties: 2,
          verified: true,
        },
      },
    },
  })

  await prisma.user.create({
    data: {
      id: IDS.landowner2,
      email: 'grace.mutasa@yahoo.com',
      phone: '+263773200002',
      full_name: 'Grace Mutasa',
      role: UserRole.LANDOWNER,
      password_hash: defaultPass,
      is_verified: true,
      landowner_profile: {
        create: {
          id_number: '63-789012B00',
          total_properties: 1,
          verified: false,  // Awaiting admin verification
        },
      },
    },
  })

  // ── 4. PROPERTIES ───────────────────────────────────────────────────────────
  console.log('🏡 Creating properties...')

  await prisma.property.create({
    data: {
      id: IDS.prop1,
      landowner_id: IDS.landowner1,
      title: 'Modern Bachelor Flat — 5 mins from UZ Main Gate',
      description:
        'A fully furnished bachelor flat in a secure complex. Walking distance to UZ library and lecture rooms. Borehole water, solar backup, and fast WiFi included.',
      property_type: PropertyType.APARTMENT,
      address: '14 Borrowdale Road, Avondale, Harare',
      gps_lat: -17.7881,
      gps_lng: 31.0531,
      landlord_phone: '+263773200001',
      landlord_email: 'sekuru.banda@gmail.com',
      monthly_rent: 120.00,
      amenities: ['wifi', 'water', 'electricity', 'security', 'furnished'],
      house_rules: 'No parties after 10pm. No pets. Visitors must sign in.',
      photos: [
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop1/main.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop1/bedroom.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop1/bathroom.jpg',
      ],
      verified: true,
      verification_status: VerificationStatus.VERIFIED,
      seeking_investment: false,
      status: PropertyStatus.BOOKED,
    },
  })

  await prisma.property.create({
    data: {
      id: IDS.prop2,
      landowner_id: IDS.landowner1,
      title: 'Shared Room — 3-Bedroom House near Seke Road',
      description:
        'One room in a well-maintained 3-bedroom house shared by 3 students. Common kitchen, lounge, and yard. Electricity, water, and security fence included. Near Route 4 bus stop.',
      property_type: PropertyType.SHARED,
      address: '7 Seke Road, Highfield, Harare',
      gps_lat: -17.8712,
      gps_lng: 31.0241,
      landlord_phone: '+263773200001',
      landlord_email: 'sekuru.banda@gmail.com',
      monthly_rent: 65.00,
      amenities: ['water', 'electricity', 'security'],
      house_rules: 'Shared chores roster. No smoking indoors. 2-month deposit required.',
      photos: [
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop2/exterior.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop2/room.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop2/kitchen.jpg',
      ],
      verified: true,
      verification_status: VerificationStatus.VERIFIED,
      seeking_investment: true,  // Linked to investment proposal
      status: PropertyStatus.AVAILABLE,
    },
  })

  await prisma.property.create({
    data: {
      id: IDS.prop3,
      landowner_id: IDS.landowner2,
      title: 'Self-Contained Cottage — Quiet Suburb',
      description:
        'Private self-contained cottage with en-suite bathroom and kitchenette. Ideal for postgraduate students wanting peace and quiet. 15 minute kombi ride to UZ.',
      property_type: PropertyType.COTTAGE,
      address: '22 Arcturus Road, Greendale, Harare',
      gps_lat: -17.8100,
      gps_lng: 31.0970,
      landlord_phone: '+263773200002',
      monthly_rent: 180.00,
      amenities: ['water', 'electricity', 'parking', 'furnished'],
      house_rules: 'No subletting. Professional students preferred.',
      photos: [
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop3/front.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop3/inside.jpg',
        'https://your-project.supabase.co/storage/v1/object/public/properties/prop3/garden.jpg',
      ],
      verified: false,
      verification_status: VerificationStatus.PENDING,
      seeking_investment: false,
      status: PropertyStatus.AVAILABLE,
    },
  })

  // ── 5. BOOKING ──────────────────────────────────────────────────────────────
  console.log('📋 Creating booking (student1 → prop1)...')

  const bookingForensicHash = await fakeForensicHash()
  const booking1Id = uuid()

  await prisma.booking.create({
    data: {
      id: booking1Id,
      student_id: IDS.student1,
      property_id: IDS.prop1,
      start_date: new Date('2026-02-01'),
      duration_months: 6,
      booking_fee: 9.00,  // Base $10 with 10% discount applied
      status: BookingStatus.CONFIRMED,
      refund_status: null,
      verification_code_used: bookingForensicHash,
      landlord_details_revealed_at: new Date('2026-01-15T10:24:00Z'),
    },
  })

  // ── 6. INVESTOR ─────────────────────────────────────────────────────────────
  console.log('💼 Creating investor...')

  await prisma.user.create({
    data: {
      id: IDS.investor1,
      email: 'mwana.chikwanda@gmail.com',
      phone: '+263774300001',
      full_name: 'Solomon Chikwanda',
      role: UserRole.INVESTOR,
      password_hash: defaultPass,
      is_verified: true,
      investor_profile: {
        create: {
          kyc_verified: true,
          total_invested: 500.00,
          active_investments: 1,
          id_document_url: 'https://your-project.supabase.co/storage/v1/object/private/kyc/investor1-id.jpg',
        },
      },
    },
  })

  // ── 7. INVESTMENT PROPOSAL + INVESTMENT ─────────────────────────────────────
  console.log('📈 Creating investment proposal...')

  await prisma.investmentProposal.create({
    data: {
      id: IDS.proposal1,
      property_id: IDS.prop2,
      landowner_id: IDS.landowner1,
      title: 'Highfield Shared House — Solar & Water Upgrade',
      description:
        'Upgrade the existing shared student house with solar panels, a borehole, and WiFi infrastructure. These additions will allow rent increase from $65 to $95/room and dramatically improve occupancy consistency.',
      current_state: '3-bedroom house with ZESA-only power and ZINWA water. Frequent outages.',
      proposed_upgrades: '5kW solar system, 3000L borehole tank, 50Mbps fibre WiFi, security camera system.',
      estimated_cost: 4200.00,
      projected_roi_percent: 22.5,
      development_timeline_months: 3,
      wanna_zonke_commitment: 1000.00,
      minimum_investment: 200.00,
      funding_goal: 3200.00,
      current_funding: 500.00,
      status: ProposalStatus.FUNDING,
      title_deed_url: 'https://your-project.supabase.co/storage/v1/object/private/deeds/prop2-deed.pdf',
    },
  })

  const investForensicHash = await fakeForensicHash()
  await prisma.investment.create({
    data: {
      id: IDS.investment1,
      investor_id: IDS.investor1,
      proposal_id: IDS.proposal1,
      amount: 500.00,
      roi_achieved: false,
      total_returns_received: 0.00,
      verification_code_used: investForensicHash,
      status: 'ACTIVE',
    },
  })

  // ── 8. SERVICE PROVIDERS ────────────────────────────────────────────────────
  console.log('✂️  Creating service providers...')

  await prisma.user.create({
    data: {
      id: IDS.provider1,
      email: 'rudo.salon@gmail.com',
      phone: '+263775400001',
      full_name: 'Rudo Makanyanga',
      role: UserRole.PROVIDER,
      password_hash: defaultPass,
      is_verified: true,
      provider_profile: {
        create: {
          service_categories: ['braiding', 'knotless', 'lashes'],
          testing_status: TestingStatus.VERIFIED,
          testing_score: 4.7,
          registration_fee_paid: true,
          fee_refunded: true,
          reliability_score: 0.96,
          discount_type: DiscountType.FIXED,
          fixed_discount_percent: 15.00,
          allows_negotiation: false,
          availability_calendar: {
            mon: { start: '09:00', end: '18:00', available: true },
            tue: { start: '09:00', end: '18:00', available: true },
            wed: { start: '09:00', end: '18:00', available: true },
            thu: { start: '09:00', end: '18:00', available: true },
            fri: { start: '09:00', end: '17:00', available: true },
            sat: { start: '10:00', end: '14:00', available: true },
            sun: { available: false },
          },
          contract_template_accepted: true,
        },
      },
    },
  })

  await prisma.user.create({
    data: {
      id: IDS.provider2,
      email: 'takudzwa.nails@gmail.com',
      phone: '+263775400002',
      full_name: 'Takudzwa Sithole',
      role: UserRole.PROVIDER,
      password_hash: defaultPass,
      is_verified: true,
      provider_profile: {
        create: {
          service_categories: ['nails'],
          testing_status: TestingStatus.IN_TESTING,
          testing_score: null,
          registration_fee_paid: true,
          fee_refunded: false,
          reliability_score: 1.00,
          discount_type: DiscountType.NEGOTIABLE,
          allows_negotiation: true,
          availability_calendar: {
            mon: { start: '10:00', end: '19:00', available: true },
            tue: { available: false },
            wed: { start: '10:00', end: '19:00', available: true },
            thu: { start: '10:00', end: '19:00', available: true },
            fri: { start: '10:00', end: '19:00', available: true },
            sat: { start: '09:00', end: '16:00', available: true },
            sun: { available: false },
          },
          contract_template_accepted: true,
        },
      },
    },
  })

  // Evaluation records for provider1 (3 clients + 3 peer + 2 external)
  console.log('⭐ Creating provider evaluations...')
  const evalBase = { provider_id: IDS.provider1, criteria_scores: {
    presentation: 4.8, technique: 4.9, hygiene: 4.6, punctuality: 4.5
  }}

  await prisma.serviceProviderEvaluation.createMany({
    data: [
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.CLIENT,          evaluator_id: IDS.student1, score: 4.8, comments: 'Absolutely loved my knotless braids!' },
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.CLIENT,          evaluator_id: IDS.student2, score: 4.6, comments: 'Professional and on time.' },
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.PEER_CLIENT,     evaluator_id: IDS.student1, score: 4.7 },
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.PEER_CLIENT,     evaluator_id: IDS.student2, score: 4.6 },
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.EXTERNAL_VIEWER, evaluator_id: IDS.admin,    score: 4.8 },
      { ...evalBase, id: uuid(), evaluator_type: EvaluatorType.EXTERNAL_VIEWER, evaluator_id: IDS.investor1,score: 4.7 },
    ],
  })

  // ── 9. WHOLESALER ───────────────────────────────────────────────────────────
  console.log('📦 Creating wholesaler...')

  await prisma.user.create({
    data: {
      id: IDS.wholesaler1,
      email: 'glamour.wholesale@gmail.com',
      phone: '+263776500001',
      full_name: 'Pamela Ncube',
      role: UserRole.WHOLESALER,
      password_hash: defaultPass,
      is_verified: true,
      wholesaler_profile: {
        create: {
          business_name: 'Glamour Cosmetics ZW',
          product_categories: ['hair_extensions', 'nail_supplies', 'skincare', 'makeup'],
          verified: true,
          fulfillment_rating: 4.8,
          wallet_balance: 0.00,
        },
      },
    },
  })

  // ── 10. COLLECTIVE INQUIRY (Cosmetics) ──────────────────────────────────────
  console.log('🛒 Creating collective inquiry...')

  await prisma.collectiveInquiry.create({
    data: {
      id: IDS.inquiry1,
      creator_id: IDS.student1,
      inquiry_type: InquiryType.COSMETICS,
      title: 'Brazilian Keratin Treatment — Group Buy',
      description:
        'Getting the premium Brazilian Keratin bundle from a verified wholesaler. Min 20 participants for group discount. Split the delivery cost.',
      product_service_details: {
        product: 'Brazilian Keratin Treatment Kit',
        category: 'hair_extensions',
        quantity_per_person: 1,
        target_price_usd: 18.00,
      },
      threshold_participants: 20,
      current_participants: 7,
      deadline: new Date('2026-06-15T23:59:00Z'),
      invite_link_code: 'KRTNTX9K',
      status: InquiryStatus.OPEN,
    },
  })

  // Students join the inquiry
  await prisma.inquiryParticipant.createMany({
    data: [
      {
        id: uuid(),
        inquiry_id: IDS.inquiry1,
        student_id: IDS.student1,
        quantity: 1,
        committed_amount: 18.00,
        status: 'JOINED',
      },
      {
        id: uuid(),
        inquiry_id: IDS.inquiry1,
        student_id: IDS.student2,
        quantity: 1,
        committed_amount: 18.00,
        status: 'JOINED',
      },
    ],
  })

  // ── 11. TRANSACTIONS ─────────────────────────────────────────────────────────
  console.log('💳 Creating transactions...')

  await prisma.transaction.createMany({
    data: [
      // Student1 deposit
      {
        id: uuid(),
        user_id: IDS.student1,
        transaction_type: TransactionType.DEPOSIT,
        amount: 200.00,
        fee: 0.00,
        status: TransactionStatus.COMPLETED,
        forensic_id_code: await fakeForensicHash(),
        code_verified_at: new Date('2026-01-10T14:30:00Z'),
        payment_method: PaymentMethod.ECOCASH,
        reference_id: 'PAY-ECOCASH-20260110-001',
        metadata: { tier: 1, paynow_poll_url: 'https://paynow.co.zw/poll/...' },
      },
      // Student1 booking fee payment
      {
        id: uuid(),
        user_id: IDS.student1,
        transaction_type: TransactionType.BOOKING_FEE,
        amount: 9.00,
        fee: 0.00,
        status: TransactionStatus.COMPLETED,
        forensic_id_code: await fakeForensicHash(),
        code_verified_at: new Date('2026-01-15T10:23:00Z'),
        payment_method: PaymentMethod.WALLET,
        metadata: { tier: 1, booking_id: booking1Id },
      },
      // Investor1 investment payment
      {
        id: uuid(),
        user_id: IDS.investor1,
        transaction_type: TransactionType.INVESTMENT,
        amount: 500.00,
        fee: 0.00,
        status: TransactionStatus.COMPLETED,
        forensic_id_code: await fakeForensicHash(),
        code_verified_at: new Date('2026-01-20T09:15:00Z'),
        payment_method: PaymentMethod.INNBUCKS,
        metadata: { tier: 3, proposal_id: IDS.proposal1, investment_id: IDS.investment1 },
      },
    ],
  })

  // ── 12. NOTIFICATIONS ────────────────────────────────────────────────────────
  console.log('🔔 Creating notifications...')

  await prisma.notification.createMany({
    data: [
      {
        id: uuid(),
        user_id: IDS.student1,
        type: NotificationType.BOOKING_CONFIRMED,
        title: 'Booking Confirmed!',
        message: 'Your booking for "Modern Bachelor Flat — 5 mins from UZ Main Gate" is confirmed. Landlord details are now unlocked.',
        read: true,
        action_url: `/bookings/${booking1Id}`,
      },
      {
        id: uuid(),
        user_id: IDS.student1,
        type: NotificationType.CODE_GENERATED,
        title: 'Verification Code Generated',
        message: 'Your Shereni Wallet verification code has been generated for your recent deposit. Check your Verification Center.',
        read: true,
        action_url: '/wallet/verification-center',
      },
      {
        id: uuid(),
        user_id: IDS.student1,
        type: NotificationType.INQUIRY_UPDATE,
        title: 'Inquiry Progress: 7/20 participants',
        message: 'Your cosmetics inquiry "Brazilian Keratin Treatment" has 7 of 20 required participants. Share the link to hit the threshold!',
        read: false,
        action_url: `/inquiries/${IDS.inquiry1}`,
      },
      {
        id: uuid(),
        user_id: IDS.landowner1,
        type: NotificationType.BOOKING_CONFIRMED,
        title: 'New Booking on Your Property',
        message: 'A student has paid the booking fee for "Modern Bachelor Flat". They have been given your contact details.',
        read: false,
        action_url: `/bookings/${booking1Id}`,
      },
      {
        id: uuid(),
        user_id: IDS.investor1,
        type: NotificationType.INVESTMENT_UPDATE,
        title: 'Investment Received',
        message: 'Your $500 investment in "Highfield Shared House — Solar & Water Upgrade" has been processed. Current funding: $1,500 / $3,200.',
        read: false,
        action_url: `/investments/${IDS.investment1}`,
      },
      {
        id: uuid(),
        user_id: IDS.provider1,
        type: NotificationType.SYSTEM,
        title: '✅ You Are Now Verified!',
        message: 'Congratulations, Rudo! You passed the Wanna Zonke provider testing with a score of 4.7/5. 75% of your registration fee has been refunded to your Shereni Wallet.',
        read: false,
      },
      {
        id: uuid(),
        user_id: IDS.provider2,
        type: NotificationType.SYSTEM,
        title: 'Testing In Progress',
        message: 'Your testing period has started. You have been assigned 5 test clients. Complete their services within 14 days.',
        read: true,
      },
    ],
  })

  console.log('\n✅ Seed complete!\n')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('🔑 All accounts use password: WannaZonke2026!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('👑 Admin:       admin@wannazonke.co.zw')
  console.log('🎓 Student 1:   chiedza@student.uz.ac.zw     (wallet: $150, 1 booking)')
  console.log('🎓 Student 2:   farai@student.uz.ac.zw       (wallet: $45.50)')
  console.log('🎓 Student 3:   rutendo@student.msu.ac.zw    (unverified)')
  console.log('🏠 Landowner 1: sekuru.banda@gmail.com       (2 properties, verified)')
  console.log('🏠 Landowner 2: grace.mutasa@yahoo.com       (1 property, pending)')
  console.log('💼 Investor:    mwana.chikwanda@gmail.com    ($500 active investment)')
  console.log('✂️  Provider 1:  rudo.salon@gmail.com         (VERIFIED, score 4.7)')
  console.log('✂️  Provider 2:  takudzwa.nails@gmail.com     (IN_TESTING)')
  console.log('📦 Wholesaler:  glamour.wholesale@gmail.com  (verified)')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`🛒 Active inquiry: /inquiries/invite/KRTNTX9K`)
  console.log(`📈 Investment proposal: ${IDS.proposal1}`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
