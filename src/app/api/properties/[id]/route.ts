import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const property = await prisma.property.findUnique({
    where: { id: params.id },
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
      // SECURITY: address, gps_lat, gps_lng, landlord_phone, landlord_email OMITTED
    },
  })

  if (!property) {
    return NextResponse.json({ error: 'Property not found.' }, { status: 404 })
  }

  if (property.verification_status !== 'VERIFIED') {
    return NextResponse.json({ error: 'Property not available.' }, { status: 404 })
  }

  return NextResponse.json({ data: { ...property, monthly_rent: Number(property.monthly_rent) } })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const property = await prisma.property.findUnique({ where: { id: params.id } })
  if (!property) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (property.landowner_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (property.status === 'BOOKED') return NextResponse.json({ error: 'Cannot edit a booked property.' }, { status: 409 })

  const body = await request.json()
  const updated = await prisma.property.update({
    where: { id: params.id },
    data: {
      title:            body.title        ?? property.title,
      description:      body.description  ?? property.description,
      monthly_rent:     body.monthly_rent ?? property.monthly_rent,
      amenities:        body.amenities    ?? property.amenities,
      house_rules:      body.house_rules  ?? property.house_rules,
      photos:           body.photos       ?? property.photos,
      seeking_investment: body.seeking_investment ?? property.seeking_investment,
    },
  })

  return NextResponse.json({ data: updated })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const property = await prisma.property.findUnique({ where: { id: params.id } })
  if (!property) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
  const isAdmin = dbUser?.role === 'ADMIN'
  const isOwner = property.landowner_id === user.id

  if (!isAdmin && !isOwner) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (property.status === 'BOOKED') return NextResponse.json({ error: 'Cannot delete a booked property.' }, { status: 409 })

  await prisma.property.delete({ where: { id: params.id } })
  return NextResponse.json({ message: 'Property deleted.' })
}
