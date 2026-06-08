import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// ── GET — fetch notifications (unread first) ──────────────────────────────────
export async function GET(_request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const notifications = await prisma.notification.findMany({
    where:   { user_id: user.id },
    orderBy: [{ read: 'asc' }, { created_at: 'desc' }],
    take:    50,
    select: {
      id:         true,
      type:       true,
      title:      true,
      message:    true,
      read:       true,
      action_url: true,
      created_at: true,
    },
  })

  // Extract inquiryId from action_url when present (/inquiries/<uuid>)
  const shaped = notifications.map(n => {
    const match = n.action_url?.match(/\/inquiries\/([a-f0-9-]{36})/)
    return {
      id:         n.id,
      type:       n.type,
      title:      n.title,
      message:    n.message,
      read:       n.read,
      inquiryId:  match?.[1] ?? null,
      action_url: n.action_url,
      createdAt:  n.created_at.toISOString(),
    }
  })

  const unreadCount = shaped.filter(n => !n.read).length

  return NextResponse.json({ notifications: shaped, unreadCount })
}

// ── PATCH — mark notifications as read ───────────────────────────────────────
export async function PATCH(request: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const { notificationIds } = (body ?? {}) as { notificationIds?: unknown }

  if (!Array.isArray(notificationIds) || notificationIds.length === 0) {
    return NextResponse.json(
      { error: 'notificationIds must be a non-empty array.' },
      { status: 400 }
    )
  }

  const ids = notificationIds.filter((id): id is string => typeof id === 'string')

  const { count } = await prisma.notification.updateMany({
    where: {
      id:      { in: ids },
      user_id: user.id,   // ownership guard — can only mark own notifications
    },
    data: { read: true },
  })

  return NextResponse.json({ updated: count })
}
