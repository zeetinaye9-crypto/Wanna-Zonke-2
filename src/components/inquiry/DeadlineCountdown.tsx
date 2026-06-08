'use client'

import { useState, useEffect } from 'react'

interface DeadlineCountdownProps {
  deadline: string  // ISO string
}

function getLabel(deadline: string): string {
  const ms = new Date(deadline).getTime() - Date.now()
  if (ms <= 0)            return 'Expired'
  const hours   = ms / 3_600_000
  const minutes = ms / 60_000
  if (hours < 1)          return `${Math.floor(minutes)}m remaining`
  if (hours < 24)         return `${Math.floor(hours)}h remaining`
  const days = Math.floor(hours / 24)
  return `${days}d remaining`
}

export function DeadlineCountdown({ deadline }: DeadlineCountdownProps) {
  const [label, setLabel] = useState(() => getLabel(deadline))

  useEffect(() => {
    const id = setInterval(() => setLabel(getLabel(deadline)), 60_000)
    return () => clearInterval(id)
  }, [deadline])

  const expired = label === 'Expired'
  const urgent  = !expired && label.endsWith('h remaining')

  return (
    <span
      className={`text-xs font-semibold ${
        expired ? 'text-status-error'   :
        urgent  ? 'text-sac-gold-dark'  :
                  'text-text-secondary'
      }`}
    >
      {label}
    </span>
  )
}
