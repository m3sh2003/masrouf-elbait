import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/database'
import { calculateMonthlySummary } from '../utils/format'
import { getSetting } from '../db/database'
import type { Transaction, MonthlySummary, SavingsVault, SavingsTransaction, QuickNote, FixedCommitment } from '../types'

export function useTransactions(monthKey: string): Transaction[] {
  return useLiveQuery(() => db.transactions.where('monthKey').equals(monthKey).reverse().sortBy('timestamp'), [monthKey]) ?? []
}

export function useAllTransactions(): Transaction[] {
  return useLiveQuery(() => db.transactions.orderBy('timestamp').reverse().toArray()) ?? []
}

export function useCategories() {
  return useLiveQuery(() => db.categories.orderBy('order').toArray()) ?? []
}

export function useMonthlySummary(monthKey: string): MonthlySummary {
  const transactions = useTransactions(monthKey)
  const carriedOver = useCarryOverBalance(monthKey)
  
  return useLiveQuery(() => calculateMonthlySummary(transactions, carriedOver), [transactions, carriedOver]) ?? {
    totalIncome: 0,
    totalExpense: 0,
    remaining: 0,
    carriedOver: 0,
    dailyAverage: 0,
    expenseByCategory: [],
  }
}

export function useCarryOverBalance(currentMonthKey: string): number {
  const carryOverEnabled = useLiveQuery(() => getSetting('carryOverEnabled', false)) ?? false
  
  return useLiveQuery(async () => {
    if (!carryOverEnabled) return 0
    
    const [year, month] = currentMonthKey.split('-').map(Number)
    const prevMonth = month === 1 ? 12 : month - 1
    const prevYear = month === 1 ? year - 1 : year
    const prevMonthKey = `${prevYear}-${prevMonth.toString().padStart(2, '0')}`
    
    const prevTransactions = await db.transactions.where('monthKey').equals(prevMonthKey).toArray()
    const prevIncome = prevTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const prevExpense = prevTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    
    return Math.max(0, prevIncome - prevExpense)
  }, [carryOverEnabled, currentMonthKey]) ?? 0
}

export function useCarryOverEnabled(): boolean {
  return useLiveQuery(() => getSetting('carryOverEnabled', false)) ?? false
}

export function useSetting<T>(key: string, defaultValue: T): T {
  return useLiveQuery(() => getSetting(key, defaultValue), [key]) ?? defaultValue
}

// Savings Vault hooks
export function useSavingsVault(): SavingsVault | undefined {
  return useLiveQuery(() => db.savingsVault.get(1)) ?? undefined
}

export function useSavingsTransactions(monthKey?: string): SavingsTransaction[] {
  return useLiveQuery(() => {
    if (monthKey) {
      return db.savingsTransactions.where('monthKey').equals(monthKey).reverse().sortBy('timestamp')
    }
    return db.savingsTransactions.orderBy('timestamp').reverse().toArray()
  }, [monthKey]) ?? []
}

// Quick Notes hooks
export function useQuickNotes(limit: number = 5): QuickNote[] {
  return useLiveQuery(() => db.quickNotes.orderBy('usageCount').reverse().limit(limit).toArray()) ?? []
}

// Fixed Commitments hooks
export function useFixedCommitments(): FixedCommitment[] {
  return useLiveQuery(() => db.fixedCommitments.where('isActive').equals(1).sortBy('order')) ?? []
}

export function useAllFixedCommitments(): FixedCommitment[] {
  return useLiveQuery(() => db.fixedCommitments.orderBy('order').toArray()) ?? []
}

export function useFixedCommitmentsWithStatus(monthKey: string) {
  return useLiveQuery(async () => {
    const commitments = await db.fixedCommitments.where('isActive').equals(1).sortBy('order')
    const statuses = await db.fixedCommitmentStatuses.where('monthKey').equals(monthKey).toArray()
    const statusMap = new Map(statuses.map(s => [s.commitmentId, s]))
    
    return commitments.map(c => ({
      ...c,
      status: statusMap.get(c.id!),
    }))
  }, [monthKey]) ?? []
}