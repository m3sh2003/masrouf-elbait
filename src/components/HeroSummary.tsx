import { useState, useMemo } from 'react'
import { TrendingDown, TrendingUp, AlertCircle, CheckCircle, AlertTriangle, Eye, EyeOff } from 'lucide-react'
import { formatEGP, maskAmount, getBalanceStatus, getStatusColor } from '../utils/format'
import type { MonthlySummary } from '../types'

interface HeroSummaryProps {
  summary: MonthlySummary
  monthLabel: string
}

export function HeroSummary({ summary, monthLabel }: HeroSummaryProps) {
  const percentageSpent = useMemo(() => {
    if (summary.totalIncome <= 0) return 0
    return (summary.totalExpense / summary.totalIncome) * 100
  }, [summary.totalIncome, summary.totalExpense])

  const status = getBalanceStatus(percentageSpent)
  const statusColor = getStatusColor(status)

  const StatusIcon = status === 'good' ? CheckCircle : status === 'warning' ? AlertTriangle : AlertCircle
  const statusLabel = status === 'good' ? 'ممتاز' : status === 'warning' ? 'تنبيه' : 'خطر'

  const [showAmounts, setShowAmounts] = useState(true)

  return (
    <div className="relative bg-surface rounded-2xl shadow-card p-5 mb-4 border border-sand/50">
      {/* Month indicator */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-slate-500 font-medium">شهر {monthLabel}</span>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-sand text-sm font-medium">
            <StatusIcon className="w-4 h-4" style={{ color: statusColor }} />
            <span style={{ color: statusColor }}>{statusLabel}</span>
          </div>
          <button
            onClick={() => setShowAmounts(!showAmounts)}
            className="p-2 rounded-xl hover:bg-sand transition-colors"
            aria-label={showAmounts ? 'إخفاء المبالغ' : 'إظهار المبالغ'}
          >
            {showAmounts ? <EyeOff className="w-5 h-5 text-slate-500" /> : <Eye className="w-5 h-5 text-slate-500" />}
          </button>
        </div>
      </div>

      {/* Main Balance */}
      <div className="mb-5">
        <p className="text-sm text-slate-500 mb-1">المتبقي معاكي حالياً</p>
        <p className="text-4xl font-bold tabular-nums" style={{ color: summary.remaining >= 0 ? '#0F766E' : '#E11D48' }}>
          {showAmounts ? formatEGP(Math.abs(summary.remaining)) : maskAmount(Math.abs(summary.remaining))}
        </p>
        {summary.remaining < 0 && (
          <p className="text-xs text-expense mt-1">عجز {showAmounts ? formatEGP(Math.abs(summary.remaining)) : maskAmount(Math.abs(summary.remaining))}</p>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
          <span>المصروف</span>
          <span>{percentageSpent.toFixed(0)}%</span>
          <span>المستلم</span>
        </div>
        <div className="h-3 rounded-full bg-sand overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${Math.min(100, percentageSpent)}%`,
              backgroundColor: statusColor,
            }}
          />
        </div>
      </div>

      {/* Stats Pills */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-sand/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
            <TrendingUp className="w-4 h-4" style={{ color: '#059669' }} />
            <span>إجمالي المستلم</span>
          </div>
          <p className="text-xl font-bold tabular-nums text-primary">{showAmounts ? formatEGP(summary.totalIncome) : maskAmount(summary.totalIncome)}</p>
          {summary.carriedOver > 0 && (
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10px]">
                مرحل: {showAmounts ? formatEGP(summary.carriedOver) : maskAmount(summary.carriedOver)}
              </span>
            </p>
          )}
        </div>

        <div className="bg-sand/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
            <TrendingDown className="w-4 h-4" style={{ color: '#E11D48' }} />
            <span>إجمالي المصروف</span>
          </div>
          <p className="text-xl font-bold tabular-nums" style={{ color: '#E11D48' }}>{showAmounts ? formatEGP(summary.totalExpense) : maskAmount(summary.totalExpense)}</p>
          <p className="text-xs text-slate-500 mt-1">
            متوسط يومي: {showAmounts ? formatEGP(summary.dailyAverage) : maskAmount(summary.dailyAverage)}
          </p>
        </div>
      </div>
    </div>
  )
}