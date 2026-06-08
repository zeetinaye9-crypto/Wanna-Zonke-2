'use client'

interface ProgressBarProps {
  current: number
  target:  number
}

export function ProgressBar({ current, target }: ProgressBarProps) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
  const met = current >= target

  const colour =
    pct < 30  ? 'bg-red-500'    :
    pct < 70  ? 'bg-yellow-500' :
                'bg-green-500'

  return (
    <div className="space-y-1.5">
      {met && (
        <p className="text-xs font-bold text-status-success flex items-center gap-1">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Goal Met!
        </p>
      )}

      {/* Track */}
      <div className="h-2.5 w-full bg-sac-green/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${colour}`}
          style={{ width: `${pct}%`, transition: 'width 0.5s ease-out' }}
        />
      </div>

      {/* Labels */}
      <div className="flex items-center justify-between text-xs text-text-secondary">
        <span>
          <span className="font-semibold text-text-primary">{current}</span> / {target} participants
        </span>
        <span className={`font-semibold ${met ? 'text-status-success' : 'text-text-secondary'}`}>
          {pct}%
        </span>
      </div>
    </div>
  )
}
