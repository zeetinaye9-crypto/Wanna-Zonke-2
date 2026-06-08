-- =============================================================================
-- Wanna Zonke — Initial Schema Migration
-- Generated from prisma/schema.prisma
-- Run manually: psql $DATABASE_URL -f this_file.sql
--   OR via Prisma: npx prisma migrate deploy
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TYPE "UserRole" AS ENUM (
  'STUDENT', 'LANDOWNER', 'INVESTOR', 'PROVIDER', 'WHOLESALER', 'ADMIN'
);

CREATE TYPE "AdminLevel" AS ENUM ('SUPER_ADMIN', 'MANAGER', 'SUPPORT');

CREATE TYPE "TestingStatus" AS ENUM (
  'NOT_TESTED', 'IN_TESTING', 'VERIFIED', 'FAILED'
);

CREATE TYPE "DiscountType" AS ENUM ('FIXED', 'NEGOTIABLE', 'BOTH');

CREATE TYPE "PropertyType" AS ENUM (
  'HOUSE', 'APARTMENT', 'COTTAGE', 'HOSTEL_ROOM', 'SHARED'
);

CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

CREATE TYPE "PropertyStatus" AS ENUM (
  'AVAILABLE', 'BOOKED', 'UNDER_DEVELOPMENT'
);

CREATE TYPE "BookingStatus" AS ENUM (
  'PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'REFUNDED', 'COMPLETED'
);

CREATE TYPE "RefundStatus" AS ENUM (
  'NOT_REQUESTED', 'PENDING', 'APPROVED', 'REJECTED', 'PROCESSED'
);

CREATE TYPE "ProposalStatus" AS ENUM (
  'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'FUNDING',
  'FULLY_FUNDED', 'IN_DEVELOPMENT', 'OPERATIONAL'
);

CREATE TYPE "InvestmentStatus" AS ENUM ('ACTIVE', 'ROI_ACHIEVED', 'WITHDRAWN');

CREATE TYPE "InquiryType" AS ENUM ('COSMETICS', 'GROOMING');

CREATE TYPE "InquiryStatus" AS ENUM (
  'OPEN', 'THRESHOLD_MET', 'PARTIALLY_MET', 'FAILED', 'FULFILLED', 'CANCELLED'
);

CREATE TYPE "ParticipantStatus" AS ENUM (
  'JOINED', 'LOCKED', 'CHARGED', 'REFUNDED', 'LEFT'
);

CREATE TYPE "EvaluatorType" AS ENUM (
  'CLIENT', 'PEER_CLIENT', 'EXTERNAL_VIEWER'
);

CREATE TYPE "TransactionType" AS ENUM (
  'DEPOSIT', 'BOOKING_FEE', 'SERVICE_PAYMENT', 'INVESTMENT', 'REFUND', 'WITHDRAWAL'
);

CREATE TYPE "TransactionStatus" AS ENUM (
  'PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'
);

CREATE TYPE "PaymentMethod" AS ENUM (
  'ECOCASH', 'INNBUCKS', 'ONEMONEY', 'OMARI', 'WALLET'
);

CREATE TYPE "NotificationType" AS ENUM (
  'BOOKING_CONFIRMED', 'PAYMENT_RECEIVED', 'CODE_GENERATED',
  'INQUIRY_UPDATE', 'PROVIDER_ASSIGNED', 'RISK_TRANSFER',
  'INVESTMENT_UPDATE', 'SYSTEM'
);

CREATE TYPE "DisputeType" AS ENUM (
  'BOOKING', 'SERVICE_QUALITY', 'INVESTMENT', 'PAYMENT', 'OTHER'
);

CREATE TYPE "DisputeStatus" AS ENUM (
  'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED'
);

CREATE TYPE "RelatedEntityType" AS ENUM (
  'BOOKING', 'INQUIRY', 'INVESTMENT', 'TRANSACTION'
);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLES
-- ─────────────────────────────────────────────────────────────────────────────

-- users
CREATE TABLE "users" (
  "id"            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "email"         TEXT NOT NULL UNIQUE,
  "phone"         TEXT NOT NULL UNIQUE,
  "full_name"     TEXT NOT NULL,
  "role"          "UserRole" NOT NULL,
  "university"    TEXT,
  "password_hash" TEXT NOT NULL,
  "is_verified"   BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- student_profiles
CREATE TABLE "student_profiles" (
  "id"                UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "student_id_number" TEXT,
  "wallet_balance"    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  "total_bookings"    INTEGER NOT NULL DEFAULT 0,
  "joined_inquiries"  INTEGER NOT NULL DEFAULT 0
);

-- landowner_profiles
CREATE TABLE "landowner_profiles" (
  "id"               UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "id_number"        TEXT NOT NULL,
  "total_properties" INTEGER NOT NULL DEFAULT 0,
  "verified"         BOOLEAN NOT NULL DEFAULT FALSE
);

-- investor_profiles
CREATE TABLE "investor_profiles" (
  "id"                 UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "kyc_verified"       BOOLEAN NOT NULL DEFAULT FALSE,
  "total_invested"     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "active_investments" INTEGER NOT NULL DEFAULT 0,
  "id_document_url"    TEXT
);

-- provider_profiles
CREATE TABLE "provider_profiles" (
  "id"                         UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "service_categories"         TEXT[] NOT NULL DEFAULT '{}',
  "testing_status"             "TestingStatus" NOT NULL DEFAULT 'NOT_TESTED',
  "testing_score"              DECIMAL(3,2),
  "registration_fee_paid"      BOOLEAN NOT NULL DEFAULT FALSE,
  "fee_refunded"               BOOLEAN NOT NULL DEFAULT FALSE,
  "reliability_score"          DECIMAL(4,3) NOT NULL DEFAULT 1.000,
  "discount_type"              "DiscountType" NOT NULL DEFAULT 'FIXED',
  "fixed_discount_percent"     DECIMAL(5,2),
  "allows_negotiation"         BOOLEAN NOT NULL DEFAULT FALSE,
  "availability_calendar"      JSONB NOT NULL DEFAULT '{}',
  "contract_template_accepted" BOOLEAN NOT NULL DEFAULT FALSE
);

-- wholesaler_profiles
CREATE TABLE "wholesaler_profiles" (
  "id"                 UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "business_name"      TEXT NOT NULL,
  "product_categories" TEXT[] NOT NULL DEFAULT '{}',
  "verified"           BOOLEAN NOT NULL DEFAULT FALSE,
  "fulfillment_rating" DECIMAL(3,2) NOT NULL DEFAULT 5.0,
  "wallet_balance"     DECIMAL(12,2) NOT NULL DEFAULT 0.00
);

-- admin_profiles
CREATE TABLE "admin_profiles" (
  "id"          UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "admin_level" "AdminLevel" NOT NULL DEFAULT 'SUPPORT',
  "permissions" JSONB NOT NULL DEFAULT '{}'
);

-- properties
CREATE TABLE "properties" (
  "id"                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "landowner_id"        UUID NOT NULL REFERENCES "landowner_profiles"("id"),
  "title"               TEXT NOT NULL,
  "description"         TEXT NOT NULL,
  "property_type"       "PropertyType" NOT NULL,
  "address"             TEXT NOT NULL,
  "gps_lat"             DECIMAL(10,8) NOT NULL,
  "gps_lng"             DECIMAL(11,8) NOT NULL,
  "landlord_phone"      TEXT NOT NULL,
  "landlord_email"      TEXT,
  "monthly_rent"        DECIMAL(10,2) NOT NULL,
  "amenities"           TEXT[] NOT NULL DEFAULT '{}',
  "house_rules"         TEXT,
  "photos"              TEXT[] NOT NULL DEFAULT '{}',
  "verified"            BOOLEAN NOT NULL DEFAULT FALSE,
  "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "seeking_investment"  BOOLEAN NOT NULL DEFAULT FALSE,
  "status"              "PropertyStatus" NOT NULL DEFAULT 'AVAILABLE',
  "created_at"          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- bookings
CREATE TABLE "bookings" (
  "id"                           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "student_id"                   UUID NOT NULL REFERENCES "student_profiles"("id"),
  "property_id"                  UUID NOT NULL REFERENCES "properties"("id"),
  "start_date"                   DATE NOT NULL,
  "duration_months"              INTEGER NOT NULL CHECK ("duration_months" BETWEEN 1 AND 12),
  "booking_fee"                  DECIMAL(10,2) NOT NULL,
  "status"                       "BookingStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "refund_status"                "RefundStatus",
  "verification_code_used"       TEXT NOT NULL,
  "created_at"                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "landlord_details_revealed_at" TIMESTAMPTZ
);

-- investment_proposals
CREATE TABLE "investment_proposals" (
  "id"                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "property_id"                 UUID NOT NULL UNIQUE REFERENCES "properties"("id"),
  "landowner_id"                UUID NOT NULL REFERENCES "landowner_profiles"("id"),
  "title"                       TEXT NOT NULL,
  "description"                 TEXT NOT NULL,
  "current_state"               TEXT NOT NULL,
  "proposed_upgrades"           TEXT NOT NULL,
  "estimated_cost"              DECIMAL(14,2) NOT NULL,
  "projected_roi_percent"       DECIMAL(6,3) NOT NULL,
  "development_timeline_months" INTEGER NOT NULL,
  "wanna_zonke_commitment"      DECIMAL(14,2) NOT NULL,
  "minimum_investment"          DECIMAL(14,2) NOT NULL,
  "funding_goal"                DECIMAL(14,2) NOT NULL,
  "current_funding"             DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "status"                      "ProposalStatus" NOT NULL DEFAULT 'DRAFT',
  "title_deed_url"              TEXT NOT NULL,
  "created_at"                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- investments
CREATE TABLE "investments" (
  "id"                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "investor_id"            UUID NOT NULL REFERENCES "investor_profiles"("id"),
  "proposal_id"            UUID NOT NULL REFERENCES "investment_proposals"("id"),
  "amount"                 DECIMAL(14,2) NOT NULL,
  "roi_achieved"           BOOLEAN NOT NULL DEFAULT FALSE,
  "total_returns_received" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  "verification_code_used" TEXT NOT NULL,
  "status"                 "InvestmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at"             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- collective_inquiries
CREATE TABLE "collective_inquiries" (
  "id"                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "creator_id"              UUID NOT NULL REFERENCES "student_profiles"("id"),
  "inquiry_type"            "InquiryType" NOT NULL,
  "title"                   TEXT NOT NULL,
  "description"             TEXT NOT NULL,
  "product_service_details" JSONB NOT NULL,
  "threshold_participants"  INTEGER NOT NULL,
  "current_participants"    INTEGER NOT NULL DEFAULT 0,
  "deadline"                TIMESTAMPTZ NOT NULL,
  "invite_link_code"        TEXT NOT NULL UNIQUE,
  "discount_percent"        DECIMAL(5,2),
  "status"                  "InquiryStatus" NOT NULL DEFAULT 'OPEN',
  "assigned_provider_id"    UUID REFERENCES "provider_profiles"("id"),
  "assigned_wholesaler_id"  UUID REFERENCES "wholesaler_profiles"("id"),
  "created_at"              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- inquiry_participants
CREATE TABLE "inquiry_participants" (
  "id"               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "inquiry_id"       UUID NOT NULL REFERENCES "collective_inquiries"("id"),
  "student_id"       UUID NOT NULL REFERENCES "student_profiles"("id"),
  "quantity"         INTEGER NOT NULL CHECK ("quantity" >= 1),
  "committed_amount" DECIMAL(10,2) NOT NULL,
  "charged_amount"   DECIMAL(10,2),
  "status"           "ParticipantStatus" NOT NULL DEFAULT 'JOINED',
  "joined_at"        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "locked_at"        TIMESTAMPTZ,
  UNIQUE ("inquiry_id", "student_id")
);

-- service_provider_evaluations
CREATE TABLE "service_provider_evaluations" (
  "id"              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "provider_id"     UUID NOT NULL REFERENCES "provider_profiles"("id"),
  "evaluator_type"  "EvaluatorType" NOT NULL,
  "evaluator_id"    UUID NOT NULL REFERENCES "users"("id"),
  "score"           DECIMAL(3,2) NOT NULL CHECK ("score" BETWEEN 1 AND 5),
  "criteria_scores" JSONB NOT NULL,
  "comments"        TEXT,
  "created_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- transactions
CREATE TABLE "transactions" (
  "id"               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"          UUID NOT NULL REFERENCES "users"("id"),
  "transaction_type" "TransactionType" NOT NULL,
  "amount"           DECIMAL(12,2) NOT NULL,
  "fee"              DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  "status"           "TransactionStatus" NOT NULL DEFAULT 'PENDING',
  "forensic_id_code" TEXT NOT NULL UNIQUE,
  "code_verified_at" TIMESTAMPTZ,
  "payment_method"   "PaymentMethod",
  "reference_id"     TEXT,
  "metadata"         JSONB,
  "created_at"       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- notifications
CREATE TABLE "notifications" (
  "id"         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"    UUID NOT NULL REFERENCES "users"("id"),
  "type"       "NotificationType" NOT NULL,
  "title"      TEXT NOT NULL,
  "message"    TEXT NOT NULL,
  "read"       BOOLEAN NOT NULL DEFAULT FALSE,
  "action_url" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- disputes
CREATE TABLE "disputes" (
  "id"                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "filed_by"            UUID NOT NULL REFERENCES "users"("id"),
  "against"             UUID NOT NULL REFERENCES "users"("id"),
  "dispute_type"        "DisputeType" NOT NULL,
  "related_entity_type" "RelatedEntityType",
  "related_entity_id"   UUID,
  "description"         TEXT NOT NULL,
  "status"              "DisputeStatus" NOT NULL DEFAULT 'OPEN',
  "resolution"          TEXT,
  "resolved_by"         UUID REFERENCES "admin_profiles"("id"),
  "created_at"          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "resolved_at"         TIMESTAMPTZ
);

-- ─────────────────────────────────────────────────────────────────────────────
-- INDEXES — performance for common query patterns
-- ─────────────────────────────────────────────────────────────────────────────

-- Property browsing
CREATE INDEX idx_properties_status     ON "properties"("status");
CREATE INDEX idx_properties_type       ON "properties"("property_type");
CREATE INDEX idx_properties_rent       ON "properties"("monthly_rent");
CREATE INDEX idx_properties_verified   ON "properties"("verified");
CREATE INDEX idx_properties_landowner  ON "properties"("landowner_id");

-- Bookings lookups
CREATE INDEX idx_bookings_student      ON "bookings"("student_id");
CREATE INDEX idx_bookings_property     ON "bookings"("property_id");
CREATE INDEX idx_bookings_status       ON "bookings"("status");

-- Inquiry browsing
CREATE INDEX idx_inquiries_type        ON "collective_inquiries"("inquiry_type");
CREATE INDEX idx_inquiries_status      ON "collective_inquiries"("status");
CREATE INDEX idx_inquiries_deadline    ON "collective_inquiries"("deadline");
CREATE INDEX idx_inquiries_creator     ON "collective_inquiries"("creator_id");

-- Investment filtering
CREATE INDEX idx_proposals_status      ON "investment_proposals"("status");
CREATE INDEX idx_investments_investor  ON "investments"("investor_id");
CREATE INDEX idx_investments_proposal  ON "investments"("proposal_id");

-- Provider discovery
CREATE INDEX idx_providers_testing     ON "provider_profiles"("testing_status");
CREATE INDEX idx_providers_reliability ON "provider_profiles"("reliability_score" DESC);

-- Wallet / transactions
CREATE INDEX idx_transactions_user     ON "transactions"("user_id");
CREATE INDEX idx_transactions_type     ON "transactions"("transaction_type");
CREATE INDEX idx_transactions_status   ON "transactions"("status");
CREATE INDEX idx_transactions_created  ON "transactions"("created_at" DESC);

-- Notifications
CREATE INDEX idx_notifications_user    ON "notifications"("user_id");
CREATE INDEX idx_notifications_read    ON "notifications"("read");

-- ─────────────────────────────────────────────────────────────────────────────
-- UPDATED_AT TRIGGER
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON "users"
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER properties_updated_at
  BEFORE UPDATE ON "properties"
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
