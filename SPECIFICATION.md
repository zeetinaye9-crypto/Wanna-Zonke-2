# SOFTWARE SPECIFICATION: Wanna Zonke
## The Student Collective Economy Platform

---

## 1. Executive Summary

Wanna Zonke is a web-based ecosystem that unifies student housing access, grooming services procurement, cosmetics collective buying, and payment security into a single platform. University students face fragmented, low-quality housing and grooming services, while landlords lack investment access to upgrade properties. The platform solves this through four integrated mechanisms: verified housing with transparent booking fees, an investment pool with platform-first capital, collective inquiry for cosmetics and grooming services with group discounts, and a rigorous service provider quality assurance system. A built-in Shereni Wallet with cryptographic transaction verification reduces fraud. The platform targets university students as primary users, with landowners, investors, service providers, and wholesalers as secondary participants.

---

## 2. Tech Stack Decision

| Layer | Technology | Reasoning |
|-------|------------|-----------|
| Frontend Framework | Next.js 14 (App Router) + React 18 + TypeScript | Server-side rendering for SEO, excellent responsive capabilities, strong ecosystem, TypeScript for type safety |
| Styling | Tailwind CSS + Headless UI | Utility-first for rapid development, easy glassmorphism effects, consistent design system, accessible components |
| Backend | Next.js API Routes + Prisma ORM | Single codebase reduces complexity, Prisma for type-safe database access, fits the 8-week timeline |
| Database | PostgreSQL (via Supabase) | Relational data with complex relationships (users, properties, inquiries, transactions), Supabase provides managed hosting, auth, and real-time features |
| Authentication | Supabase Auth + custom role-based middleware | Built-in email/password and OAuth, extendable for university SSO later, row-level security for data isolation |
| Payment Integration | Paynow Zimbabwe API (EcoCash, InnBucks, OneMoney) | Single gateway covering all required mobile money platforms |
| File Storage | Supabase Storage | Property photos, provider portfolios, verification documents |
| Real-time Features | Supabase Realtime | Notifications, booking status updates, collective inquiry progress |
| Email/SMS | Resend (email) + custom SMS gateway | Transactional emails, verification codes, notifications |
| Hosting | Vercel (frontend) + Supabase (backend) | Free tier available, scales with usage, minimal DevOps |
| Testing | Vitest + Playwright | Unit and E2E testing within budget and timeline |

---

## 3. User Roles & Permissions Matrix

| Role | Can Access | Can Create | Can Edit | Can Delete | Special Permissions |
|------|------------|------------|----------|------------|---------------------|
| Guest (Unregistered) | Property listings (no addresses/GPS), service provider profiles (limited), platform information | Nothing | Nothing | Nothing | Must register to perform any action |
| Student | All property details after booking fee, collective inquiries, Shereni Wallet, booking history | Collective inquiries, service bookings, wallet deposits | Own profile, own inquiries before threshold met, booking details before confirmation | Own inquiries (refund if threshold not met), own account | Join multiple inquiries, pay booking fees, receive verification codes, submit service provider reviews |
| Landowner | Own property listings, investment proposals, booking status, notifications | Property listings, investment proposals, physical meeting requests | Own properties, own proposals, own profile | Own listings (if not booked), own proposals | Receives notifications only (no direct student contact until booking fee paid), cannot view student identities before booking |
| Investor | Available investment properties, own portfolio, ROI progress bar, transaction history | Investment interest indications, meeting requests, wallet deposits | Own profile, investment preferences | Nothing | Can invest in multiple properties simultaneously, view real-time ROI tracking |
| Grooming Service Provider | Own bookings, testing status, service contracts, payment receipts | Service registration, testing application | Own profile, service catalog, availability calendar | Own services (if no active bookings) | Subject to testing protocol, bound by default contract, receives automated reassignment notifications |
| Cosmetics Wholesaler | Incoming collective orders, tender contracts, payment receipts | Product catalog, pricing | Own catalog, own pricing, order fulfillment status | Own products | Receives bulk payments through Shereni Wallet, subject to automated reassignment if procurement delayed |
| Platform Admin | Everything — all listings, users, transactions, disputes, analytics | Users (manual override), platform settings, testing thresholds | All content, all user roles, all transactions (audit log), platform configuration | Any content, user accounts (with safeguards), fraudulent listings | Supervises investment and development, resolves disputes, sets testing thresholds, views all transactions, manages admin dashboard, verifies properties and providers |

---

## 4. Complete User Flows

### Flow 1: Student Registration & Onboarding

1. Student lands on Wanna Zonke homepage
2. Clicks "Sign Up"
3. Enters full name, email, phone number, university (dropdown), password
4. Receives email verification link (for now; university email verification to be added post-UZ partnership)
5. Clicks verification link → account activated
6. Redirected to Shereni Wallet setup prompt
7. Can skip or set up wallet immediately
8. Lands on student dashboard

**Error States:**
- Email already registered → "An account with this email already exists. Log in?"
- Weak password → inline validation with requirements
- Network failure → retry with exponential backoff

---

### Flow 2: Housing Browsing & Booking

1. Student navigates to "Housing" from main navigation
2. Views property cards: photo gallery (carousel), amenities icons, house rules summary, monthly rent, distance from campus
3. Filters by: price range, property type, distance, amenities, availability date
4. Clicks property → detailed view with all specifications, photos, amenities, house rules, verified badge
5. Address, GPS pin, and landlord contact are hidden — shown as blurred/obscured with overlay: "Pay booking fee to unlock full details"
6. Student clicks "Book This Room"
7. Selects desired reservation period (start date, duration — algorithm enforces maximum, e.g., 12 months, with notification if approaching limit)
8. System displays booking fee amount (platform-set fixed fee, with algorithm-calculated maximum discount applied automatically)
9. Student confirms → redirected to Shereni Wallet
10. Enters verification code sent to mobile/account notification center
11. Payment processed → booking confirmed
12. Immediately after successful payment: Full property details unlock — exact address, GPS pin, landlord contact information displayed
13. Student receives booking confirmation with all details in dashboard and via email

**Booking Fee Rules (Platform-Set, Negotiable with Max Discount):**
- Base fee set by platform admin in settings panel
- Algorithm applies maximum allowable discount automatically (e.g., base fee $10, max discount 30%, floor $7)
- Admin can adjust: base fee amount, max discount percentage, minimum floor
- Fee is non-refundable after 24-hour cooling-off period (see refund policy below)

**Refund Policy (Recommended):**
- 24-hour cooling-off period after payment → full refund available, no questions asked
- After 24 hours → booking fee becomes non-refundable
- Exception: If landlord cancels or property is materially misrepresented → full refund always, plus platform penalty to landlord
- Exception: If student finds the property uninhabitable on move-in (documented) → full refund within 48 hours of move-in date
- All refunds processed back to Shereni Wallet

**Edge Cases:**
- Two students attempt to book same room simultaneously → first to complete payment wins; second sees "This room is no longer available" with alternative suggestions
- Reservation period exceeds maximum → inline notification: "Maximum reservation period is 12 months. Please adjust your dates."
- Landlord delists property while student is viewing → "This property is no longer available" notification on refresh

---

### Flow 3: Collective Inquiry — Cosmetics

1. Student navigates to "Collective Inquiry" → selects "Cosmetics"
2. Creates new inquiry:
   - Product name/category
   - Desired quantity per person
   - Target price per unit (optional)
   - Deadline date/time
3. Platform auto-sets minimum threshold (admin-configured, e.g., 20 participants or $200 total order value)
4. System generates unique invite link
5. Student shares link via WhatsApp, social media, or direct copy
6. Other students click link → view inquiry details → click "Join Inquiry"
7. Each joining student specifies their quantity and confirms
8. Real-time progress bar shows: current participants / threshold, time remaining
9. At deadline:
   - Threshold met → All participants' Shereni Wallets are charged their committed amount; order placed with wholesaler; students notified with fulfillment timeline
   - Threshold partially met → Participants charged at the partially-achieved discount tier (if applicable); or given choice: proceed at current price or receive full refund
   - Threshold not met at all → All holds released, no charges, participants notified
10. Cosmetics wholesaler receives consolidated order with delivery instructions
11. Automated reassignment: if wholesaler doesn't confirm fulfillment within platform-set timeframe, order auto-transfers to next qualified wholesaler
12. Students receive delivery/collection notifications

**Constraints:**
- Student can join multiple inquiries simultaneously as long as they have sufficient wallet balance for all commitments
- Joining requires wallet pre-authorization (hold on funds, not charge until threshold met)
- Leaving inquiry: allowed until 24 hours before deadline; after that, commitment is locked

---

### Flow 4: Collective Inquiry — Grooming Services

1. Student navigates to "Collective Inquiry" → selects "Grooming Services"
2. Browses verified service providers (those who passed testing) by category: haircuts, braiding, knotless installations, nail technology, lash extensions
3. Creates inquiry specifying:
   - Service type
   - Number of participants needed (minimum platform-set, e.g., 5)
   - Preferred date range
   - Location preference (on-campus/off-campus)
4. Invite link generated and shared
5. Threshold met → service provider assigned (algorithm selects based on availability, rating, proximity)
6. Default contract/agreement auto-generated between provider and student group
7. Discount applied (fixed platform discount, or negotiated if provider has enabled negotiation preference)
8. Payment processed through Shereni Wallet upon service completion confirmation
9. Post-service: students rate provider through multi-layered evaluation system

**Provider Discount Settings:**
- Fixed discount: set by provider in their profile (e.g., "15% off for groups of 5+")
- Negotiable: provider can toggle "Open to negotiation" which allows inquiry creator to propose a rate

---

### Flow 5: Investment Pool — Landowner

1. Landowner registers and submits property for listing
2. During listing, landowner can indicate "Seeking Investment for Upgrades"
3. Submits investment proposal: current state, proposed upgrades, estimated cost, expected revenue increase
4. Admin verifies property title deed for authenticity and consistency
5. Admin reviews proposal → approves or requests revisions
6. If approved → property listed with "Investment Opportunity" badge
7. Wanna Zonke commits as first depositor (capital from shareholder dividends/separate funding)
8. Property visible to investors with: ROI projections, current funding progress, Wanna Zonke commitment amount, minimum additional investment, development timeline
9. Investors browse, indicate interest, schedule physical appointments through platform
10. Investor deposits through Shereni Wallet → funds held in escrow until project fully funded
11. Once fully funded → development begins, investors see real-time ROI progress bar
12. Revenue share: 75% to Wanna Zonke + investors until ROI achieved, then ≥40% thereafter

---

### Flow 6: Investment Pool — Investor

1. Investor registers, completes KYC verification (basic for MVP: ID upload, phone verification)
2. Browses "Investment Opportunities" — filterable by property type, location, ROI projection, funding progress
3. Views detailed property investment page: current state photos, proposed upgrades, financial projections, Wanna Zonke's committed amount, minimum investment, risk assessment
4. Clicks "Express Interest" → prompted to schedule physical meeting/appointment
5. After due diligence → clicks "Invest Now"
6. Enters investment amount (must meet project minimum)
7. Deposits funds through Shereni Wallet
8. Dashboard shows: active investments, ROI progress bar (real-time), profit distributions received, projected vs. actual returns
9. Can invest in multiple properties simultaneously if sufficient capital

---

### Flow 7: Service Provider Testing & Verification

1. Grooming service provider registers → pays non-refundable registration fee
2. Enters testing queue → admin assigns 5 test clients
3. Provider delivers services to 5 clients
4. Each client submits evaluation against established threshold (e.g., ≥4/5 on satisfaction metrics)
5. Same 5 clients evaluate each other's assessments (mutual evaluation for consistency)
6. 10–15 external viewers review anonymized before/after photos or service documentation, provide quality ratings
7. System aggregates scores:
   - Client satisfaction average
   - Mutual evaluation consistency score
   - External viewer rating average
8. Pass threshold met → Provider verified, 75% of registration fee refunded to their Shereni Wallet, profile goes live
9. Pass threshold not met → Provider receives feedback report, can reapply after 30 days, registration fee not refunded

**Admin Configuration:**
- Admin sets: pass threshold score, number of test clients (default 5), number of external viewers (default 10–15), evaluation criteria/rubric
- Admin dashboard allows manual override in edge cases (documented with reason)

---

### Flow 8: Automated Risk Transfer

1. Verified service provider receives booking
2. Provider must confirm booking within platform-set timeframe (e.g., 24 hours)
3. If provider confirms: Booking locked, reminders sent 48h and 24h before service
4. If provider fails to confirm: System flags as delayed → manual task transfer
5. Automated risk transfer triggers:
   - Algorithm queries available verified providers for same service category, date, location
   - Ranks by: rating, proximity, availability, past reliability
   - Auto-assigns to highest-ranked available provider
   - Original provider notified of reassignment
   - Student group notified of new provider with option to accept or request different provider
6. Reassigned provider receives booking with standard contract
7. Original provider's reliability score impacted (affects future booking priority)

---

### Flow 9: Shereni Wallet — Deposit & Payment

1. User (any role with wallet) navigates to Shereni Wallet
2. Views balance, transaction history
3. Clicks "Add Funds"
4. Selects payment method: EcoCash, InnBucks, OneMoney, O'Mari
5. Enters amount
6. Redirected to payment gateway (Paynow)
7. Completes mobile money authorization
8. Upon successful deposit:
   - Funds appear in wallet
   - System generates cryptic forensic ID code (alphanumeric token, similar to Zimbabwe mobile network airtime recharge PINs — e.g., 12-16 character unique code)
   - Code sent to user's mobile number AND internal notification center ("Verification Center" tab in wallet)
9. For outgoing payments (booking fees, service payments, investments):
   - User initiates payment
   - System prompts: "Enter verification code sent to your mobile/Verification Center"
   - User enters cryptic forensic ID
   - Code validated → payment processed
   - Transaction recorded with cryptographic signature in audit log

**Tiered Confirmation Rules:**
- Tier 1 (Under $20): Verification code only
- Tier 2 ($20–$200): Verification code + confirm payment details screen
- Tier 3 (Over $200): Verification code + confirm details + biometric/PIN confirmation (if device supports)
- Admin can configure tiers and thresholds

---

## 5. Data Models & Relationships

### User (Base)

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto-generated | Primary key |
| email | String | Yes | Valid email format, unique | |
| phone | String | Yes | Zimbabwe format (+263 XX XXX XXXX), unique | |
| full_name | String | Yes | Min 2 characters | |
| role | Enum | Yes | STUDENT, LANDOWNER, INVESTOR, PROVIDER, WHOLESALER, ADMIN | |
| university | String | Conditional | Required if role=STUDENT | Nullable for now, will be required after UZ partnership |
| password_hash | String | Yes | Supabase managed | |
| is_verified | Boolean | Yes | Default false | Email verification |
| created_at | DateTime | Yes | Auto | |
| updated_at | DateTime | Yes | Auto | |

### StudentProfile

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| student_id_number | String | No | | For future university verification |
| wallet_balance | Decimal | Yes | Default 0.00 | Cached for quick display |
| total_bookings | Int | Yes | Default 0 | |
| joined_inquiries | Int | Yes | Default 0 | |

### LandownerProfile

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| id_number | String | Yes | National ID | For title deed verification |
| total_properties | Int | Yes | Default 0 | |
| verified | Boolean | Yes | Default false | Admin verification |

### InvestorProfile

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| kyc_verified | Boolean | Yes | Default false | |
| total_invested | Decimal | Yes | Default 0.00 | |
| active_investments | Int | Yes | Default 0 | |
| id_document_url | String | Conditional | Required for KYC | Supabase Storage URL |

### ProviderProfile (Grooming Service)

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| service_categories | String[] | Yes | Enum array | haircut, braiding, knotless, nails, lashes |
| testing_status | Enum | Yes | NOT_TESTED, IN_TESTING, VERIFIED, FAILED | |
| testing_score | Decimal | No | 0-5 | Aggregate from evaluations |
| registration_fee_paid | Boolean | Yes | Default false | |
| fee_refunded | Boolean | Yes | Default false | 75% on pass |
| reliability_score | Decimal | Yes | Default 1.0 | 0-1, impacts booking priority |
| discount_type | Enum | Yes | FIXED, NEGOTIABLE, BOTH | |
| fixed_discount_percent | Decimal | No | 0-100 | If FIXED or BOTH |
| allows_negotiation | Boolean | Yes | Default false | |
| availability_calendar | JSON | Yes | | Weekly schedule |
| contract_template_accepted | Boolean | Yes | Default false | Must accept default contract terms |

### WholesalerProfile

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| business_name | String | Yes | | |
| product_categories | String[] | Yes | | Cosmetics categories |
| verified | Boolean | Yes | Default false | Admin verification |
| fulfillment_rating | Decimal | Yes | Default 5.0 | 1-5 scale |
| wallet_balance | Decimal | Yes | Default 0.00 | Receives bulk payments |

### AdminProfile

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | | FK to User |
| admin_level | Enum | Yes | SUPER_ADMIN, MANAGER, SUPPORT | |
| permissions | JSON | Yes | | Granular permission flags |

### Property

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| landowner_id | UUID | Yes | FK to LandownerProfile | |
| title | String | Yes | Min 5 chars | |
| description | Text | Yes | Min 20 chars | |
| property_type | Enum | Yes | HOUSE, APARTMENT, COTTAGE, HOSTEL_ROOM, SHARED | |
| address | String | Yes | | Hidden until booking fee paid |
| gps_lat | Decimal | Yes | | Hidden until booking fee paid |
| gps_lng | Decimal | Yes | | Hidden until booking fee paid |
| landlord_phone | String | Yes | | Hidden until booking fee paid |
| landlord_email | String | No | | Hidden until booking fee paid |
| monthly_rent | Decimal | Yes | USD | |
| amenities | String[] | Yes | Enum array | wifi, water, electricity, security, parking, furnished |
| house_rules | Text | No | | |
| photos | String[] | Yes | Min 3 | Supabase Storage URLs |
| verified | Boolean | Yes | Default false | Admin verification |
| verification_status | Enum | Yes | PENDING, VERIFIED, REJECTED | |
| seeking_investment | Boolean | Yes | Default false | |
| status | Enum | Yes | AVAILABLE, BOOKED, UNDER_DEVELOPMENT | |
| created_at | DateTime | Yes | Auto | |
| updated_at | DateTime | Yes | Auto | |

### Booking

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| student_id | UUID | Yes | FK to StudentProfile | |
| property_id | UUID | Yes | FK to Property | |
| start_date | Date | Yes | Future date | |
| duration_months | Int | Yes | 1-12 | Platform max enforced |
| booking_fee | Decimal | Yes | | Platform-set with discount applied |
| status | Enum | Yes | PENDING_PAYMENT, CONFIRMED, CANCELLED, REFUNDED, COMPLETED | |
| refund_status | Enum | No | NOT_REQUESTED, PENDING, APPROVED, REJECTED, PROCESSED | |
| verification_code_used | String | Yes | | Cryptic forensic ID for this transaction |
| created_at | DateTime | Yes | Auto | |
| landlord_details_revealed_at | DateTime | No | | Timestamp when contact info unlocked |

### InvestmentProposal

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| property_id | UUID | Yes | FK to Property | |
| landowner_id | UUID | Yes | FK to LandownerProfile | |
| title | String | Yes | | |
| description | Text | Yes | | |
| current_state | Text | Yes | | |
| proposed_upgrades | Text | Yes | | |
| estimated_cost | Decimal | Yes | | |
| projected_roi_percent | Decimal | Yes | | |
| development_timeline_months | Int | Yes | | |
| wanna_zonke_commitment | Decimal | Yes | | First depositor amount |
| minimum_investment | Decimal | Yes | | Per investor |
| funding_goal | Decimal | Yes | | Total needed from external investors |
| current_funding | Decimal | Yes | Default 0 | |
| status | Enum | Yes | DRAFT, PENDING_REVIEW, APPROVED, FUNDING, FULLY_FUNDED, IN_DEVELOPMENT, OPERATIONAL | |
| title_deed_url | String | Yes | | Verified document |
| created_at | DateTime | Yes | Auto | |

### Investment

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| investor_id | UUID | Yes | FK to InvestorProfile | |
| proposal_id | UUID | Yes | FK to InvestmentProposal | |
| amount | Decimal | Yes | ≥ proposal minimum_investment | |
| roi_achieved | Boolean | Yes | Default false | |
| total_returns_received | Decimal | Yes | Default 0.00 | |
| verification_code_used | String | Yes | | |
| status | Enum | Yes | ACTIVE, ROI_ACHIEVED, WITHDRAWN | |
| created_at | DateTime | Yes | Auto | |

### CollectiveInquiry

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| creator_id | UUID | Yes | FK to StudentProfile | |
| inquiry_type | Enum | Yes | COSMETICS, GROOMING | |
| title | String | Yes | | |
| description | Text | Yes | | |
| product_service_details | JSON | Yes | | Type-specific details |
| threshold_participants | Int | Yes | | Platform-set minimum |
| current_participants | Int | Yes | Default 0 | |
| deadline | DateTime | Yes | Future | |
| invite_link_code | String | Yes | Unique, short | Generated, shareable |
| discount_percent | Decimal | Conditional | | If GROOMING and provider has fixed discount |
| status | Enum | Yes | OPEN, THRESHOLD_MET, PARTIALLY_MET, FAILED, FULFILLED, CANCELLED | |
| assigned_provider_id | UUID | Conditional | FK to ProviderProfile | If GROOMING |
| assigned_wholesaler_id | UUID | Conditional | FK to WholesalerProfile | If COSMETICS |
| created_at | DateTime | Yes | Auto | |

### InquiryParticipant

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| inquiry_id | UUID | Yes | FK to CollectiveInquiry | |
| student_id | UUID | Yes | FK to StudentProfile | |
| quantity | Int | Yes | ≥1 | |
| committed_amount | Decimal | Yes | | Pre-authorized hold on wallet |
| charged_amount | Decimal | No | | Actual amount charged |
| status | Enum | Yes | JOINED, LOCKED, CHARGED, REFUNDED, LEFT | |
| joined_at | DateTime | Yes | Auto | |
| locked_at | DateTime | No | | 24h before deadline |

### ServiceProviderEvaluation

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| provider_id | UUID | Yes | FK to ProviderProfile | |
| evaluator_type | Enum | Yes | CLIENT, PEER_CLIENT, EXTERNAL_VIEWER | |
| evaluator_id | UUID | Yes | FK to User | |
| score | Decimal | Yes | 1-5 | |
| criteria_scores | JSON | Yes | | Per-criterion breakdown |
| comments | Text | No | | |
| created_at | DateTime | Yes | Auto | |

### Transaction

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| user_id | UUID | Yes | FK to User | |
| transaction_type | Enum | Yes | DEPOSIT, BOOKING_FEE, SERVICE_PAYMENT, INVESTMENT, REFUND, WITHDRAWAL | |
| amount | Decimal | Yes | | |
| fee | Decimal | Yes | Default 0 | Platform fee if applicable |
| status | Enum | Yes | PENDING, COMPLETED, FAILED, REFUNDED | |
| forensic_id_code | String | Yes | Unique, 12-16 chars | Cryptic verification code |
| code_verified_at | DateTime | No | | When code was confirmed |
| payment_method | Enum | No | ECOCASH, INNBUCKS, ONEMONEY, OMARI, WALLET | |
| reference_id | String | No | | External payment reference |
| metadata | JSON | No | | Additional transaction context |
| created_at | DateTime | Yes | Auto | |

### Notification

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| user_id | UUID | Yes | FK to User | |
| type | Enum | Yes | BOOKING_CONFIRMED, PAYMENT_RECEIVED, CODE_GENERATED, INQUIRY_UPDATE, PROVIDER_ASSIGNED, RISK_TRANSFER, INVESTMENT_UPDATE, SYSTEM | |
| title | String | Yes | | |
| message | Text | Yes | | |
| read | Boolean | Yes | Default false | |
| action_url | String | No | | Deep link |
| created_at | DateTime | Yes | Auto | |

### Dispute

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| id | UUID | Yes | Auto | |
| filed_by | UUID | Yes | FK to User | |
| against | UUID | Yes | FK to User | |
| dispute_type | Enum | Yes | BOOKING, SERVICE_QUALITY, INVESTMENT, PAYMENT, OTHER | |
| related_entity_type | Enum | No | BOOKING, INQUIRY, INVESTMENT, TRANSACTION | |
| related_entity_id | UUID | No | | Polymorphic reference |
| description | Text | Yes | | |
| status | Enum | Yes | OPEN, UNDER_REVIEW, RESOLVED, CLOSED | |
| resolution | Text | No | | Admin resolution notes |
| resolved_by | UUID | No | FK to AdminProfile | |
| created_at | DateTime | Yes | Auto | |
| resolved_at | DateTime | No | | |

---

### Key Relationships

```
User (1) ─── (1) StudentProfile / LandownerProfile / InvestorProfile / ProviderProfile / WholesalerProfile / AdminProfile
LandownerProfile (1) ─── (N) Property
Property (1) ─── (N) Booking
Property (1) ─── (1) InvestmentProposal
InvestmentProposal (1) ─── (N) Investment
StudentProfile (1) ─── (N) Booking
StudentProfile (1) ─── (N) CollectiveInquiry (as creator)
StudentProfile (N) ─── (N) CollectiveInquiry (via InquiryParticipant)
ProviderProfile (1) ─── (N) ServiceProviderEvaluation
ProviderProfile (1) ─── (N) CollectiveInquiry (as assigned)
WholesalerProfile (1) ─── (N) CollectiveInquiry (as assigned)
InvestorProfile (1) ─── (N) Investment
User (1) ─── (N) Transaction
User (1) ─── (N) Notification
User (1) ─── (N) Dispute (as filer or against)
```

---

## 6. API Endpoints / Service Layer

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/signup | None | Register new user |
| POST | /api/auth/login | None | Login |
| POST | /api/auth/logout | User | Logout |
| POST | /api/auth/verify-email | None | Verify email token |
| POST | /api/auth/reset-password | None | Request password reset |

### Properties

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/properties | None | List properties (filters: price, type, amenities, distance) |
| GET | /api/properties/:id | None | Property details (address/GPS hidden if not booked) |
| POST | /api/properties | Landowner | Create property listing |
| PUT | /api/properties/:id | Landowner | Update own property |
| DELETE | /api/properties/:id | Landowner/Admin | Delete property |
| GET | /api/properties/:id/full-details | Student (who paid) | Full details including address, GPS, landlord contact |

### Bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/bookings | Student | Create booking (initiates payment flow) |
| GET | /api/bookings | Student/Landowner | List bookings (filtered by user) |
| GET | /api/bookings/:id | Student/Landowner | Booking details |
| POST | /api/bookings/:id/refund | Student | Request refund |
| PUT | /api/bookings/:id/cancel | Landowner | Cancel booking (penalty may apply) |

### Collective Inquiries

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/inquiries | Student | Create collective inquiry |
| GET | /api/inquiries | Student | List inquiries (open, by type) |
| GET | /api/inquiries/:id | Student | Inquiry details with progress |
| POST | /api/inquiries/:id/join | Student | Join inquiry (wallet pre-auth) |
| POST | /api/inquiries/:id/leave | Student | Leave inquiry (if before lock) |
| GET | /api/inquiries/invite/:code | Student | Join via invite link |

### Investment

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/investment-proposals | Landowner | Create investment proposal |
| GET | /api/investment-proposals | Investor/Admin | List proposals |
| GET | /api/investment-proposals/:id | Investor | Proposal details |
| POST | /api/investments | Investor | Make investment |
| GET | /api/investments | Investor | My investments with ROI data |
| POST | /api/investment-proposals/:id/schedule-meeting | Investor | Request physical meeting |

### Service Provider Testing

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/providers/register-testing | Provider | Apply for testing |
| GET | /api/providers/testing-queue | Admin | View providers awaiting testing |
| POST | /api/evaluations | Student/Viewer | Submit evaluation |
| GET | /api/providers/:id/evaluations | Admin/Provider | View evaluation results |
| PUT | /api/providers/:id/verify | Admin | Approve/reject provider |

### Shereni Wallet

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/wallet | User | Get wallet balance and transactions |
| POST | /api/wallet/deposit | User | Initiate deposit via payment gateway |
| POST | /api/wallet/verify-code | User | Verify cryptic forensic ID for transaction |
| GET | /api/wallet/transactions | User | Transaction history |
| GET | /api/wallet/verification-center | User | View pending verification codes |

### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/admin/dashboard | Admin | Overview stats |
| GET | /api/admin/users | Admin | List/manage users |
| GET | /api/admin/transactions | Admin | All transactions |
| PUT | /api/admin/properties/:id/verify | Admin | Verify/reject property |
| GET | /api/admin/disputes | Admin | List disputes |
| PUT | /api/admin/disputes/:id/resolve | Admin | Resolve dispute |
| PUT | /api/admin/settings | Admin | Platform configuration (fees, thresholds, etc.) |
| GET | /api/admin/audit-log | Admin | All administrative actions |

### Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/notifications | User | User notifications |
| PUT | /api/notifications/:id/read | User | Mark as read |
| PUT | /api/notifications/read-all | User | Mark all as read |

---

## 7. Responsive Design Specification

### Design System: "Sacramento Glass"

**Color Palette:**
- Primary: Sacramento Green `#043927` — deep forest green
- Secondary: Sacramento State Gold `#C4B581` — muted gold
- Accent: Light Green `#7BA05B` — fresh accent
- Background: Off-white `#FAFAF7` — warm light
- Surface: White with opacity `#FFFFFF · 80%` — glass panels
- Text Primary: Near-black `#1A1A1A`
- Text Secondary: Muted `#5A5A5A`
- Error: Soft red `#D94A4A`
- Success: Green `#2D8B4E`

**Glassmorphism Implementation (Tailwind):**

```
glass-panel: bg-white/80 backdrop-blur-md border border-white/20 shadow-[0_8px_32px_rgba(4,57,39,0.08)]
glass-card:  bg-white/70 backdrop-blur-sm border border-white/20 shadow-[0_4px_16px_rgba(4,57,39,0.06)]
glass-nav:   bg-white/90 backdrop-blur-lg border-b border-white/30
```

**Typography:**
- Headings: Inter or Plus Jakarta Sans, weight 600–700
- Body: Inter, weight 400–500
- Monospace (forensic codes): JetBrains Mono or Fira Code

**Breakpoints (Tailwind defaults):**
- `sm`: 640px — mobile landscape
- `md`: 768px — tablet portrait
- `lg`: 1024px — tablet landscape / small desktop
- `xl`: 1280px — desktop
- `2xl`: 1536px — large desktop

**Component Library Conventions:**
- All interactive elements: minimum 44×44px touch target
- Cards: rounded-2xl with glass-card class
- Buttons: rounded-xl, primary uses sacramento-green bg, secondary uses gold border
- Forms: rounded-xl inputs with subtle border, focus ring in accent green
- Modals: glass-panel with backdrop blur overlay
- Progress bars: animated, green fill on off-white track
- Badges: rounded-full, color-coded by status

**Mobile-First Layout:**
- Navigation: bottom tab bar on mobile, side rail on desktop
- Property cards: single column on mobile, 2-col on md, 3-col on lg
- Dashboard: stacked cards on mobile, grid on desktop
- Wallet: full-screen modal on mobile, slide-over panel on desktop

---

## 8. Security Considerations

- All sensitive property fields (address, GPS, landlord contact) enforced server-side — never sent in API response unless booking confirmed
- Forensic ID codes: generated server-side using cryptographically secure random function (e.g., `crypto.randomBytes`), stored hashed in DB
- Row-level security in Supabase: users can only access their own records
- JWT tokens: short expiry (15 min access, 7-day refresh)
- Rate limiting on all auth endpoints and payment initiation
- Audit log: all admin actions, all payment events, all verification code usages recorded immutably
- KYC documents stored in private Supabase Storage bucket (signed URLs only)

---

## 9. MVP Scope (8-Week Build)

**In Scope:**
- Student, Landowner, Investor, Provider, Wholesaler, Admin roles
- Housing listing, browsing, and booking with fee gate
- Shereni Wallet (deposit via Paynow, forensic code verification)
- Collective Inquiry — Cosmetics (basic flow)
- Collective Inquiry — Grooming (basic flow)
- Service Provider testing pipeline
- Investment Proposal creation and investor browsing
- Admin dashboard (core: user management, property verification, dispute log)
- Email notifications via Resend
- Mobile-responsive UI with Sacramento Glass design system

**Post-MVP / Future:**
- University email SSO (post-UZ partnership)
- Student ID number verification
- Biometric confirmation for Tier 3 payments
- O'Mari payment method integration
- Advanced ROI analytics dashboard
- Provider mobile app (React Native)
- AI-powered property recommendations
- SMS gateway for forensic code delivery

---

*Specification Version: 1.0 — Wanna Zonke MVP*
*Last Updated: 2026*
