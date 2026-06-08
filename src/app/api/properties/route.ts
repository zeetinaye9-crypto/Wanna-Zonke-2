import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const minRent   = searchParams.get('minRent')
  const maxRent   = searchParams.get('maxRent')
  const type      = searchParams.get('type')
  const amenities = searchParams.get('amenities')?.split(',').filter(Boolean) ?? []
  const status    = searchParams.get('status') ?? 'AVAILABLE'
  const page      = Math.max(1, Number(searchParams.get('page') ?? 1))
  const limit     = Math.min(24, Number(searchParams.get('limit') ?? 12))

  const where: Record<string, unknown> = {
    verification_status: 'VERIFIED',
  }

  if (status !== 'all') where.status = status
  if (type) where.property_type = type
  if (minRent || maxRent) {
    where.monthly_rent = {}
    if (minRent) (where.monthly_rent as Record<string, unknown>).gte = Number(minRent)
    if (maxRent) (where.monthly_rent as Record<string, unknown>).lte = Number(maxRent)
  }
  if (amenities.length > 0) {
    where.amenities = { hasEvery: amenities }
  }

  const [properties, total] = await Promise.all([
    prisma.property.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      // SECURITY: select only public fields — never address/GPS/contact
      select: {
        id: true,
        title: true,
        description: true,
        property_type: true,
        monthly_rent: true,
        amenities: true,
        house_rules: true,
        photos: true,
        verified: true,
        verification_status: true,
        seeking_investment: true,
        status: true,
        created_at: true,
        landowner_id: true,
      },
    }),
    prisma.property.count({ where }),
  ])

  return NextResponse.json({
    data: properties.map(p => ({
      ...p,
      monthly_rent: Number(p.monthly_rent),
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  })
}

export async function POST(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const landowner = await prisma.landownerProfile.findUnique({ where: { id: user.id } })
  if (!landowner) {
    return NextResponse.json({ error: 'Landowner profile required' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const {
      title, description, property_type, address, gps_lat, gps_lng,
      landlord_phone, landlord_email, monthly_rent, amenities,
      house_rules, photos, seeking_investment,
    } = body

    // Validation
    if (!title || title.length < 5) return NextResponse.json({ error: 'Title must be at least 5 characters.' }, { status: 400 })
    if (!description || description.length < 20) return NextResponse.json({ error: 'Description must be at least 20 characters.' }, { status: 400 })
    if (!photos || photos.length < 3) return NextResponse.json({ error: 'At least 3 photos are required.' }, { status: 400 })
    if (!monthly_rent || isNaN(Number(monthly_rent))) return NextResponse.json({ error: 'Valid monthly rent required.' }, { status: 400 })

    const property = await prisma.property.create({
      data: {
        landowner_id: landowner.id,
        title: title.trim(),
        description: description.trim(),
        property_type,
        address: address.trim(),
        gps_lat,
        gps_lng,
        landlord_phone: landlord_phone.trim(),
        landlord_email: landlord_email?.trim() || null,
        monthly_rent: Number(monthly_rent),
        amenities: amenities ?? [],
        house_rules: house_rules?.trim() || null,
        photos,
        seeking_investment: Boolean(seeking_investment),
        verification_status: 'PENDING',
        verified: false,
        status: 'AVAILABLE',
      },
    })

    // Update landowner property count
    await prisma.landownerProfile.update({
      where: { id: landowner.id },
      data: { total_properties: { increment: 1 } },
    })

    return NextResponse.json({ data: property }, { status: 201 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to create property.' }, { status: 500 })
  }
}
