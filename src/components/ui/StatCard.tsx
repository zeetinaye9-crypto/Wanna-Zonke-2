import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string | number
  icon: ReactNode
  trend?: { value: string; positive: boolean }
  accent?: boolean
}

export function StatCard({ label, value, icon, trend, accent }: StatCardProps) {
  return (
    <div className={`glass-card p-5 flex flex-col gap-3 ${accent ? 'border-sac-green/30 bg-sac-green/5' : ''}`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center
          ${accent ? 'bg-sac-green text-white' : 'bg-sac-green/10 text-sac-green'}`}>
          {icon}
        </div>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
            ${trend.positive ? 'bg-status-success/10 text-status-success' : 'bg-status-error/10 text-status-error'}`}>
            {trend.positive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-text-primary tracking-tight">{value}</p>
        <p className="text-sm text-text-secondary mt-0.5">{label}</p>
      </div>
    </div>
  )
}
