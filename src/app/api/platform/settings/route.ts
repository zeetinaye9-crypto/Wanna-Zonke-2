import { NextResponse } from 'next/server'
import { DEFAULT_SETTINGS, calculateBookingFee } from '@/lib/platform'

export async function GET() {
  const feeBreakdown = calculateBookingFee(DEFAULT_SETTINGS)
  return NextResponse.json({
    data: {
      ...DEFAULT_SETTINGS,
      bookingFeeBreakdown: feeBreakdown,
    },
  })
}
