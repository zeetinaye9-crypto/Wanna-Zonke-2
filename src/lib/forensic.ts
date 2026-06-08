import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'

// ── Character set: no 0/O/1/I to avoid visual confusion ──────────────────────
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generates a cryptographically secure forensic ID code.
 * Mirrors Zimbabwe mobile network airtime recharge PIN format.
 *
 * Short (12 chars):  XXXX-XXXX-XXXX   — Tier 1 (<$20)
 * Long  (15 chars):  XXXXX-XXXXX-XXXXX — Tier 2/3 ($20+)
 */
export function generateForensicCode(long = false): string {
  const len   = long ? 15 : 12
  const bytes = crypto.randomBytes(len)
  let raw = ''
  Array.from(bytes).forEach(b => { raw += CHARSET[b % CHARSET.length] })
  if (long) {
    // XXXXX-XXXXX-XXXXX
    return `${raw.slice(0,5)}-${raw.slice(5,10)}-${raw.slice(10,15)}`
  }
  // XXXX-XXXX-XXXX
  return `${raw.slice(0,4)}-${raw.slice(4,8)}-${raw.slice(8,12)}`
}

/** Bcrypt hash of the plaintext code — this is what gets stored in the DB */
export async function hashForensicCode(code: string): Promise<string> {
  return bcrypt.hash(code, 10)
}

/** Verify a user-supplied code against a stored bcrypt hash */
export async function verifyForensicCode(code: string, hash: string): Promise<boolean> {
  // Normalise: uppercase, remove any spaces the user may have typed
  return bcrypt.compare(code.trim().toUpperCase(), hash)
}

/**
 * Determine payment tier from amount.
 * Tier 1 (<$20)   : code only
 * Tier 2 ($20–$200): code + confirm screen
 * Tier 3 (>$200)  : code + confirm + PIN
 */
export function getPaymentTier(amount: number): 1 | 2 | 3 {
  if (amount < 20)   return 1
  if (amount <= 200) return 2
  return 3
}

/** Human-readable tier label */
export function getTierLabel(tier: 1 | 2 | 3): string {
  return {
    1: 'Code only',
    2: 'Code + confirm',
    3: 'Code + confirm + PIN',
  }[tier]
}

/**
 * Expiry: codes are valid for 15 minutes after generation.
 * Returns the expiry Date for a code created at `createdAt`.
 */
export function getCodeExpiry(createdAt: Date): Date {
  return new Date(createdAt.getTime() + 15 * 60_000)
}

export function isCodeExpired(createdAt: Date): boolean {
  return Date.now() > getCodeExpiry(createdAt).getTime()
}

export function timeUntilExpiry(createdAt: Date): string {
  const ms = getCodeExpiry(createdAt).getTime() - Date.now()
  if (ms <= 0) return 'Expired'
  const mins = Math.floor(ms / 60_000)
  const secs = Math.floor((ms % 60_000) / 1000)
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`
}

// ── Forensic code issuance ────────────────────────────────────────────────────

export interface IssuedCode {
  /** Plaintext code — shown to user ONCE via notification + SMS */
  plaintext: string
  /** Bcrypt hash — stored in transaction.forensic_id_code */
  hash: string
  tier: 1 | 2 | 3
  expiresAt: Date
}

/**
 * Generates a code, hashes it, stores a CODE_GENERATED notification
 * (the Verification Center reads these), and logs a mock SMS.
 *
 * The plaintext code is embedded in the notification message so the
 * Verification Center can display it to the user.
 *
 * Called server-side only — never exposed to client directly.
 */
export async function issueForensicCode(params: {
  userId: string
  amount: number
  transactionType: string
  phone: string
  /** Human-readable context for the notification */
  context: string
}): Promise<IssuedCode> {
  const tier      = getPaymentTier(params.amount)
  const long      = tier > 1
  const plaintext = generateForensicCode(long)
  const hash      = await hashForensicCode(plaintext)
  const expiresAt = getCodeExpiry(new Date())

  // Store as CODE_GENERATED notification — this IS the Verification Center entry.
  // The plaintext code is in the message; only the authenticated owner can read it.
  await prisma.notification.create({
    data: {
      user_id:    params.userId,
      type:       'CODE_GENERATED',
      title:      `Verification code for ${formatTxType(params.transactionType)}`,
      message:    JSON.stringify({
        code:        plaintext,          // shown in Verification Center
        amount:      params.amount,
        tier,
        context:     params.context,
        expires_at:  expiresAt.toISOString(),
        tx_type:     params.transactionType,
      }),
      read:       false,
      action_url: '/dashboard/student/wallet?tab=verification',
    },
  })

  // Mock SMS — in production this calls an SMS gateway
  console.log(
    `[SMS → ${params.phone}] Wanna Zonke verification code: ${plaintext}`,
    `(Tier ${tier}, expires ${expiresAt.toLocaleTimeString()})`
  )

  return { plaintext, hash, tier, expiresAt }
}

function formatTxType(type: string): string {
  return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
}
