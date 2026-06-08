import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } })
  if (dbUser?.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const search = request.nextUrl.searchParams.get('search')?.trim() ?? ''

  const students = await prisma.user.findMany({
    where: {
      role: 'STUDENT',
      ...(search
        ? {
            OR: [
              { full_name: { contains: search, mode: 'insensitive' } },
              { email:     { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    select: { id: true, full_name: true, email: true },
    orderBy: { full_name: 'asc' },
    take: 20,
  })

  return NextResponse.json({
    students: students.map(s => ({ id: s.id, name: s.full_name, email: s.email })),
  })
}
