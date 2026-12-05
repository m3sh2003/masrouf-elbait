import { useState, useMemo } from 'react'
import { Wallet, Edit2, Search, X } from 'lucide-react'
import { formatEGP, formatDateLabel, formatTime } from '../utils/format'
import { getCategoryLucideIcon, getCategoryColor, INCOME_COLOR } from '../constants/categories'
import type { Transaction, Category } from '../types'

interface LedgerListProps {
  transactions: Transaction[]
  categories: Category[]
  selectedCategoryFilter: string | null
  onCategoryFilterChange: (categoryId: string | null) => void
  onEdit: (transaction: Transaction) => void
  onDelete: (id: number) => void
}

const FILTER_TABS = [
  { id: 'all', label: 'الكل', icon: null },
  { id: 'expense', label: 'المصاريف', icon: '💸' },
  { id: 'income', label: 'المستلم', icon: '💰' },
] as const

export function LedgerList({ 
  transactions, 
  categories, 
  selectedCategoryFilter, 
  onCategoryFilterChange,
  onEdit, 
  onDelete: _onDelete 
}: LedgerListProps) {
  const [filterTab, setFilterTab] = useState<'all' | 'expense' | 'income'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const categoryMap = useMemo(() => 
    new Map(categories.map(c => [c.name, c])),
    [categories]
  )

  const filteredTransactions = useMemo(() => {
    let result = transactions

    if (filterTab !== 'all') {
      result = result.filter(t => t.type === filterTab)
    }

    if (selectedCategoryFilter) {
      result = result.filter(t => t.categoryId === selectedCategoryFilter)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase()
      result = result.filter(t => 
        t.note.toLowerCase().includes(query) ||
        (t.categoryId && t.categoryId.toLowerCase().includes(query)) ||
        (t.paymentMethod && t.paymentMethod.toLowerCase().includes(query))
      )
    }

    return result
  }, [transactions, filterTab, selectedCategoryFilter, searchQuery])

  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, Transaction[]>()
    
    filteredTransactions.forEach(tx => {
      const date = new Date(tx.timestamp)
      const dateKey = formatDateLabel(date)
      if (!groups.has(dateKey)) {
        groups.set(dateKey, [])
      }
      groups.get(dateKey)!.push(tx)
    })

    return Array.from(groups.entries()).map(([dateLabel, txs]) => ({
      dateLabel,
      transactions: txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
      subtotal: txs.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0),
    }))
  }, [filteredTransactions])

  const hasFilters = filterTab !== 'all' || selectedCategoryFilter || searchQuery.trim()

  if (transactions.length === 0) {
    return (
      <div className="bg-surface rounded-2xl shadow-card p-8 mb-4 border border-sand/50 text-center">
        <Wallet className="w-16 h-16 mx-auto text-sand mb-4" />
        <h3 className="text-lg font-bold text-slate-600 mb-2">لا توجد معاملات بعد</h3>
        <p className="text-slate-400">ابدأ بتسجيل مصروف أو استلام مصروف</p>
      </div>
    )
  }

  if (filteredTransactions.length === 0) {
    return (
      <div className="bg-surface rounded-2xl shadow-card p-8 mb-4 border border-sand/50 text-center">
        <Search className="w-16 h-16 mx-auto text-sand mb-4" />
        <h3 className="text-lg font-bold text-slate-600 mb-2">لا توجد نتائج</h3>
        <p className="text-slate-400">جرب تغيير الفلتر أو البحث</p>
      </div>
    )
  }

  return (
    <div className="bg-surface rounded-2xl shadow-card overflow-hidden mb-4 border border-sand/50">
      {/* Filters */}
      <div className="p-4 border-b border-sand/50 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ابحث في الملاحظات أو الفئات..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-sand/30 text-slate-800 placeholder-slate-400"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {FILTER_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all ${
                filterTab === tab.id
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-sand/30 hover:bg-sand/50 text-slate-700'
              }`}
            >
              {tab.icon && <span>{tab.icon}</span>}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Active Category Filter */}
        {selectedCategoryFilter && (
          <div className="flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-xl px-3 py-2">
            <span className="text-sm font-medium text-primary">{categoryMap.get(selectedCategoryFilter)?.name || selectedCategoryFilter}</span>
            <button
              onClick={() => onCategoryFilterChange(null)}
              className="p-1 rounded hover:bg-primary/20 transition-colors"
            >
              <X className="w-4 h-4 text-primary" />
            </button>
          </div>
        )}

        {hasFilters && (
          <button
            onClick={() => {
              setFilterTab('all')
              setSearchQuery('')
              onCategoryFilterChange(null)
            }}
            className="text-sm text-primary font-medium hover:underline flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            مسح الفلاتر
          </button>
        )}
      </div>

      {/* Transaction List */}
      <div className="divide-y divide-sand/50">
        {groupedTransactions.map((group) => (
          <div key={group.dateLabel} className="animate-fade-in">
            {/* Date Header */}
            <div className="px-4 py-3 bg-sand/30 flex items-center justify-between">
              <span className="font-bold text-slate-700">{group.dateLabel}</span>
              <span className={`text-sm font-mono tabular-nums px-2 py-0.5 rounded-full ${
                group.subtotal >= 0 ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'
              }`}>
                {group.subtotal >= 0 ? '+' : ''}{formatEGP(group.subtotal)}
              </span>
            </div>

            {/* Transactions */}
            {group.transactions.map((tx) => (
              <button
                key={tx.id}
                onClick={() => onEdit(tx)}
                className="w-full p-4 hover:bg-sand/30 transition-colors flex items-center gap-3 text-right"
              >
                {/* Category Icon */}
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
                  {tx.type === 'income' ? (
                    <div className="w-full h-full rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: `${INCOME_COLOR}20`, color: INCOME_COLOR }}>
                      <Wallet className="w-6 h-6" />
                    </div>
                  ) : (
                    <div className="w-full h-full rounded-xl flex items-center justify-center text-2xl" style={{ 
                      backgroundColor: `${getCategoryColor(tx.categoryId || '')}20`, 
                      color: getCategoryColor(tx.categoryId || '') 
                    }}>
                      {tx.categoryId ? getCategoryLucideIcon(tx.categoryId) : '📦'}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-slate-800 truncate">
                      {tx.type === 'income' ? 'مبلغ مستلم' : (tx.categoryId || 'غير مصنف')}
                    </p>
                    <span className={`font-bold tabular-nums text-sm ${
                      tx.type === 'income' ? 'text-income' : 'text-expense'
                    }`}>
                      {tx.type === 'income' ? '+' : '−'} {formatEGP(tx.amount)}
                    </span>
                  </div>
                  {(tx.note || (tx.type === 'income' && tx.paymentMethod)) && (
                    <p className="text-sm text-slate-500 truncate mt-0.5 flex items-center gap-1">
                      {tx.note && tx.note}
                      {tx.type === 'income' && tx.paymentMethod && (
                        <>
                          <span className="px-1.5 py-0.5 rounded text-xs bg-sand text-slate-600">{tx.paymentMethod}</span>
                        </>
                      )}
                    </p>
                  )}
                </div>

                {/* Time */}
                <div className="flex flex-col items-end gap-1 text-xs text-slate-400">
                  <span>{formatTime(new Date(tx.timestamp))}</span>
                  <Edit2 className="w-4 h-4 opacity-50 hover:opacity-100 transition-opacity" />
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
