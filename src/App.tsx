import { useState, useEffect, useCallback } from 'react'
import { initializeDatabase } from './db/database'
import { useTransactions, useCategories, useMonthlySummary, useCarryOverEnabled } from './hooks/useTransactions'
import { getMonthKey, getMonthLabel } from './utils/format'
import { getAllCategoriesWithDefaults } from './constants/categories'
import { ChevronLeft, ChevronRight, Plus, Share2, Settings, Wallet, PiggyBank, Bell } from 'lucide-react'
import { HeroSummary } from './components/HeroSummary'
import { AnalyticsCard } from './components/AnalyticsCard'
import { TransactionModal } from './components/TransactionModal'
import { LedgerList } from './components/LedgerList'
import { SettingsModal } from './components/SettingsModal'
import { ShareModal } from './components/ShareModal'
import { SavingsVault } from './components/SavingsVault'
import { FixedCommitments } from './components/FixedCommitments'
import { BackupReminder } from './components/BackupReminder'
import { initializeNotifications } from './services/notifications'
import type { Transaction } from './types'
import './index.css'

function App() {
  const [currentMonthKey, setCurrentMonthKey] = useState(() => getMonthKey())
  const [expenseModalOpen, setExpenseModalOpen] = useState(false)
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [savingsVaultModalOpen, setSavingsVaultModalOpen] = useState(false)
  const [fixedCommitmentsModalOpen, setFixedCommitmentsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)

  const transactions = useTransactions(currentMonthKey)
  const categories = useCategories()
  const summary = useMonthlySummary(currentMonthKey)
  const carryOverEnabled = useCarryOverEnabled()

  const monthLabel = getMonthLabel(currentMonthKey)
  const allCategories = getAllCategoriesWithDefaults(categories)

  // Initialize database
  useEffect(() => {
    initializeDatabase().then(() => setIsInitialized(true))
  }, [])

  // Initialize notifications (for Android APK)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      initializeNotifications().catch(console.error)
    }
  }, [])

  // Reset filter when month changes
  useEffect(() => {
    setSelectedCategoryFilter(null)
  }, [currentMonthKey])

  const navigateMonth = (delta: number) => {
    const [year, month] = currentMonthKey.split('-').map(Number)
    const date = new Date(year, month - 1 + delta, 1)
    setCurrentMonthKey(getMonthKey(date))
  }

  const handleAddTransaction = useCallback(async (data: Transaction) => {
    const { addTransaction } = await import('./db/database')
    await addTransaction(data)
  }, [])

  const handleUpdateTransaction = useCallback(async (id: number, updates: Partial<Transaction>) => {
    const { updateTransaction } = await import('./db/database')
    await updateTransaction(id, updates)
  }, [])

  const handleDeleteTransaction = useCallback(async (id: number) => {
    const { deleteTransaction } = await import('./db/database')
    await deleteTransaction(id)
  }, [])

  const handleSaveTransaction = useCallback((data: Omit<Transaction, 'id' | 'monthKey'> & { monthKey: string }) => {
    if (editingTransaction) {
      handleUpdateTransaction(editingTransaction.id!, data)
    } else {
      handleAddTransaction(data)
    }
    setEditingTransaction(null)
  }, [editingTransaction, handleAddTransaction, handleUpdateTransaction])

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx)
    if (tx.type === 'expense') {
      setExpenseModalOpen(true)
    } else {
      setIncomeModalOpen(true)
    }
  }

  const handleCategoryFilter = (categoryId: string | null) => {
    setSelectedCategoryFilter(categoryId)
  }

  const handleCarryOverToggle = async (enabled: boolean) => {
    const { setSetting } = await import('./db/database')
    await setSetting('carryOverEnabled', enabled)
  }

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-3xl" style={{ backgroundColor: '#0F766E20', color: '#0F766E' }}>
            💰
          </div>
          <p className="text-primary font-bold text-xl">مصروف البيت</p>
          <p className="text-slate-500 mt-2">جاري التحميل...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background pb-24" dir="rtl">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-sand/50 px-4 py-3 safe-area-top">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-primary">مصروف البيت</h1>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSavingsVaultModalOpen(true)}
                className="p-2.5 rounded-xl hover:bg-sand transition-colors"
                aria-label="صندوق التحويش"
              >
                <PiggyBank className="w-5 h-5 text-primary" />
              </button>
              <button
                onClick={() => setFixedCommitmentsModalOpen(true)}
                className="p-2.5 rounded-xl hover:bg-sand transition-colors"
                aria-label="الالتزامات الثابتة"
              >
                <Bell className="w-5 h-5 text-primary" />
              </button>
              <button
                onClick={() => setShareModalOpen(true)}
                className="p-2.5 rounded-xl hover:bg-sand transition-colors"
                aria-label="مشاركة الملخص"
              >
                <Share2 className="w-5 h-5 text-primary" />
              </button>
              <button
                onClick={() => setSettingsModalOpen(true)}
                className="p-2.5 rounded-xl hover:bg-sand transition-colors"
                aria-label="الإعدادات"
              >
                <Settings className="w-5 h-5 text-primary" />
              </button>
            </div>
          </div>

          {/* Month Switcher */}
          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 rounded-xl hover:bg-sand transition-colors"
              aria-label="الشهر السابق"
            >
              <ChevronLeft className="w-6 h-6 text-primary" />
            </button>
            <span className="font-bold text-lg text-slate-800 px-4 py-1.5 rounded-lg bg-sand/50 min-w-[180px] text-center">
              {monthLabel}
            </span>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 rounded-xl hover:bg-sand transition-colors"
              aria-label="الشهر التالي"
            >
              <ChevronRight className="w-6 h-6 text-primary" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-4 space-y-4">
        {/* Hero Summary Card */}
        <HeroSummary summary={summary} monthLabel={monthLabel} />

        {/* Savings Vault (Inline) */}
        <SavingsVault />

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setEditingTransaction(null)
              setExpenseModalOpen(true)
            }}
            className="py-4 rounded-xl font-bold text-lg text-white shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            style={{ backgroundColor: '#E11D48' }}
          >
            <Plus className="w-5 h-5" />
            تسجيل مصروف
          </button>
          <button
            onClick={() => {
              setEditingTransaction(null)
              setIncomeModalOpen(true)
            }}
            className="py-4 rounded-xl font-bold text-lg text-white shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            style={{ backgroundColor: '#059669' }}
          >
            <Wallet className="w-5 h-5" />
            استلام مصروف
          </button>
        </div>

        {/* Analytics Card */}
        <AnalyticsCard
          expenseByCategory={summary.expenseByCategory}
          totalExpense={summary.totalExpense}
          onCategoryClick={handleCategoryFilter}
          selectedCategory={selectedCategoryFilter}
        />

        {/* Transaction Ledger */}
        <LedgerList
          transactions={transactions}
          categories={allCategories}
          selectedCategoryFilter={selectedCategoryFilter}
          onCategoryFilterChange={handleCategoryFilter}
          onEdit={handleEditTransaction}
          onDelete={handleDeleteTransaction}
        />
      </main>

      {/* Floating Action Button when scrolled */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 md:hidden">
        <button
          onClick={() => {
            setEditingTransaction(null)
            setExpenseModalOpen(true)
          }}
          className="w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-2xl text-white active:scale-95 transition-transform"
          style={{ backgroundColor: '#E11D48' }}
        >
          +
        </button>
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSave={handleSaveTransaction}
        initialData={editingTransaction?.type === 'expense' ? editingTransaction : null}
        type="expense"
        categories={categories}
        monthKey={currentMonthKey}
      />

      <TransactionModal
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        onSave={handleSaveTransaction}
        initialData={editingTransaction?.type === 'income' ? editingTransaction : null}
        type="income"
        categories={categories}
        monthKey={currentMonthKey}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        currentMonthKey={currentMonthKey}
        carryOverEnabled={carryOverEnabled}
        onCarryOverToggle={handleCarryOverToggle}
        categories={categories}
      />

      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        summary={summary}
        monthLabel={monthLabel}
        monthKey={currentMonthKey}
      />

      <SavingsVault
        isOpen={savingsVaultModalOpen}
        onClose={() => setSavingsVaultModalOpen(false)}
        isStandalone
      />

      <FixedCommitments
        isOpen={fixedCommitmentsModalOpen}
        onClose={() => setFixedCommitmentsModalOpen(false)}
        monthKey={currentMonthKey}
        isStandalone
      />

      <BackupReminder onClose={() => {}} />
    </div>
  )
}

export default App