import { useMemo, useState } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatEGP } from '../utils/format'
import type { CategoryExpense } from '../types'

interface AnalyticsCardProps {
  expenseByCategory: CategoryExpense[]
  totalExpense: number
  onCategoryClick?: (categoryId: string | null) => void
  selectedCategory: string | null
}

const COLORS = [
  '#22C55E', '#F97316', '#3B82F6', '#EAB308', '#8B5CF6',
  '#EC4899', '#EF4444', '#06B6D4', '#6366F1', '#F43F5E',
  '#A855F7', '#14B8A6', '#FB923C', '#60A5FA', '#FDE047',
]

export function AnalyticsCard({ expenseByCategory, totalExpense, onCategoryClick, selectedCategory }: AnalyticsCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const chartData = useMemo(() => 
    expenseByCategory.map((cat, i) => ({
      name: cat.categoryName,
      value: cat.total,
      color: cat.color || COLORS[i % COLORS.length],
      percentage: cat.percentage,
      categoryId: cat.categoryId,
    }))
  , [expenseByCategory])

  if (totalExpense === 0 || expenseByCategory.length === 0) {
    return null
  }

  const handleClick = (index: number) => {
    const cat = chartData[index]
    if (onCategoryClick) {
      onCategoryClick(selectedCategory === cat.categoryId ? null : cat.categoryId)
    }
    setActiveIndex(activeIndex === index ? null : index)
  }

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: typeof chartData[0]; value: number }> }) => {
    if (!active || !payload || !payload[0]) return null
    const { payload: data, value } = payload[0]
    return (
      <div className="bg-surface border border-sand/50 rounded-lg shadow-card p-3 min-w-[180px]">
        <p className="font-bold text-primary">{data.name}</p>
        <p className="text-sm text-slate-600 mt-0.5">{formatEGP(value)} <span className="text-slate-400">({data.percentage.toFixed(1)}%)</span></p>
      </div>
    )
  }

  return (
    <div className="bg-surface rounded-2xl shadow-card p-5 mb-4 border border-sand/50">
      <h3 className="text-lg font-bold text-primary mb-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#0F766E' }} />
        تحليل مصاريف الشهر
      </h3>

      <div className="relative h-[240px] flex items-center justify-center mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
              nameKey="name"
              label={({ name, percent }) => percent && percent > 0.08 ? `${name} ${(percent * 100).toFixed(0)}%` : ''}
              labelLine={false}
              onClick={({ payload }) => handleClick(payload.index as number)}
              onMouseEnter={({ payload }) => setActiveIndex(payload.index as number)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {chartData.map((_, i) => (
                <Cell key={i} fill={chartData[i].color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Center total */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-xs text-slate-500">إجمالي المصروف</p>
          <p className="text-2xl font-bold tabular-nums text-primary">{formatEGP(totalExpense)}</p>
        </div>
      </div>

      {/* Category Legend List */}
      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {chartData.map((cat, i) => (
          <button
            key={cat.categoryId}
            onClick={() => handleClick(i)}
            className={`w-full text-right p-3 rounded-xl transition-all duration-200 flex items-center gap-3 ${
              selectedCategory === cat.categoryId
                ? 'bg-primary/10 border border-primary/30'
                : 'bg-sand/30 hover:bg-sand/50'
            }`}
            style={{ borderLeft: `4px solid ${cat.color}` }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
              style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
            >
              {cat.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0 text-right">
              <p className="font-medium text-slate-800 truncate">{cat.name}</p>
              <p className="text-sm text-slate-500">{formatEGP(cat.value)}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="font-bold text-sm" style={{ color: cat.color }}>
                {cat.percentage.toFixed(1)}%
              </span>
              <div className="w-20 h-1.5 bg-sand rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
