export interface Transaction {
  id?: number
  type: 'income' | 'expense'
  amount: number
  categoryId?: string
  paymentMethod?: string
  note: string
  timestamp: string
  monthKey: string
}

export interface Settings {
  key: string
  value: unknown
}

export interface Category {
  id?: number
  name: string
  icon: string
  color: string
  isDefault: boolean
  order: number
}

export interface MonthlySummary {
  totalIncome: number
  totalExpense: number
  remaining: number
  carriedOver: number
  dailyAverage: number
  expenseByCategory: CategoryExpense[]
}

export interface CategoryExpense {
  categoryId: string
  categoryName: string
  icon: string
  color: string
  total: number
  percentage: number
}

export interface DateGroup {
  dateLabel: string
  transactions: Transaction[]
  subtotal: number
}

// Savings Vault (حوالة/ادخار)
export interface SavingsVault {
  id?: number
  balance: number
  goalAmount: number
  goalName: string
  updatedAt: string
}

// Savings Transaction (for history)
export interface SavingsTransaction {
  id?: number
  type: 'deposit' | 'withdraw'
  amount: number
  note: string
  timestamp: string
  monthKey: string
}

// Quick Notes (for smart suggestions)
export interface QuickNote {
  id?: number
  note: string
  categoryId?: string
  usageCount: number
  lastUsed: string
}

// Fixed Monthly Commitments (الفواتير الثابتة)
export interface FixedCommitment {
  id?: number
  name: string
  amount: number
  categoryId: string
  paymentMethod?: string
  dueDate: number // day of month (1-31)
  isActive: boolean
  order: number
}

export interface FixedCommitmentStatus {
  id?: number
  commitmentId: number
  monthKey: string
  isPaid: boolean
  paidAmount?: number
  paidAt?: string
  transactionId?: number
}

export interface DateGroup {
  dateLabel: string
  transactions: Transaction[]
  subtotal: number
}