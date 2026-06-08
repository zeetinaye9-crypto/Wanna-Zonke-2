import { getTierLabel } from '@/lib/forensic'

interface TierBadgeProps {
  tier: 1 | 2 | 3
  showLabel?: boolean
  size?: 'sm' | 'md'
}

const TIER_CONFIG = {
  1: {
    bg:      'bg-sac-green/10',
    text:    'text-sac-green',
    border:  'border-sac-green/20',
    dot:     'bg-sac-green',
    icon:    '🔑',
    req:     'Code only',
    desc:    'Enter your 12-character verification code',
  },
  2: {
    bg:      'bg-sac-gold/15',
    text:    'text-sac-green-800',
    border:  'border-sac-gold/30',
    dot:     'bg-sac-gold',
    icon:    '🔐',
    req:     'Code + confirm',
    desc:    'Enter code then confirm transaction details',
  },
  3: {
    bg:      'bg-sac-green/8',
    text:    'text-sac-green',
    border:  'border-sac-green/25',
    dot:     'bg-accent-green',
    icon:    '🛡️',
    req:     'Code + confirm + PIN',
    desc:    'Enter code, confirm details, then your PIN',
  },
} as const

export function TierBadge({ tier, showLabel = true, size = 'sm' }: TierBadgeProps) {
  const cfg = TIER_CONFIG[tier]
  const pad = size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1'
  const txt = size === 'sm' ? 'text-[10px]' : 'text-xs'

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold
                      ${cfg.bg} ${cfg.text} ${cfg.border} ${pad} ${txt}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} shrink-0`} />
      Tier {tier}{showLabel ? ` — ${getTierLabel(tier)}` : ''}
    </span>
  )
}

/** Full tier explanation card — used inside the modal */
export function TierExplainer({ tier }: { tier: 1 | 2 | 3 }) {
  const cfg = TIER_CONFIG[tier]
  return (
    <div className={`rounded-xl border p-3 ${cfg.bg} ${cfg.border}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-base">{cfg.icon}</span>
        <span className={`text-xs font-bold ${cfg.text}`}>Tier {tier} verification</span>
      </div>
      <p className="text-xs text-text-secondary">{cfg.desc}</p>
    </div>
  )
}

/** Amount threshold legend — shown in wallet info section */
export function TierThresholdLegend() {
  return (
    <div className="space-y-2">
      {([1, 2, 3] as const).map(tier => {
        const cfg  = TIER_CONFIG[tier]
        const range = tier === 1 ? 'Under $20' : tier === 2 ? '$20 – $200' : 'Over $200'
        return (
          <div key={tier} className="flex items-center gap-3">
            <TierBadge tier={tier} showLabel={false} />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-text-primary">{range}</span>
              <span className="text-xs text-text-secondary ml-2">{cfg.req}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
