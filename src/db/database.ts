import Dexie, { type Table } from 'dexie'
import type { Transaction, Settings, Category, SavingsVault, SavingsTransaction, QuickNote, FixedCommitment, FixedCommitmentStatus } from '../types'

export class AppDatabase extends Dexie {
  transactions!: Table<Transaction>
  settings!: Table<Settings>
  categories!: Table<Category>
  savingsVault!: Table<SavingsVault>
  savingsTransactions!: Table<SavingsTransaction>
  quickNotes!: Table<QuickNote>
  fixedCommitments!: Table<FixedCommitment>
  fixedCommitmentStatuses!: Table<FixedCommitmentStatus>

  constructor() {
    super('MasroufElBaitDB')
    this.version(2).stores({
      transactions: '++id, type, amount, categoryId, paymentMethod, note, timestamp, monthKey',
      settings: 'key',
      categories: '++id, name, icon, color, isDefault, order',
      savingsVault: '++id',
      savingsTransactions: '++id, type, amount, note, timestamp, monthKey',
      quickNotes: '++id, note, categoryId, usageCount, lastUsed',
      fixedCommitments: '++id, name, amount, categoryId, paymentMethod, dueDate, isActive, order',
      fixedCommitmentStatuses: '++id, commitmentId, monthKey, isPaid, paidAmount, paidAt, transactionId',
    })
  }
}

export const db = new AppDatabase()

// Default Egyptian categories
export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'خضار وفاكهة', icon: '🥬', color: '#22C55E', isDefault: true, order: 1 },
  { name: 'لحوم وفراخ وأسماك', icon: '🍗', color: '#F97316', isDefault: true, order: 2 },
  { name: 'بقالة وسوبر ماركت', icon: '🛒', color: '#3B82F6', isDefault: true, order: 3 },
  { name: 'عيش ومخبوزات', icon: '🍞', color: '#EAB308', isDefault: true, order: 4 },
  { name: 'فواتير وإنترنت', icon: '📱', color: '#8B5CF6', isDefault: true, order: 5 },
  { name: 'دروس ومصاريف الأولاد', icon: '📚', color: '#EC4899', isDefault: true, order: 6 },
  { name: 'صحة وأدوية', icon: '💊', color: '#EF4444', isDefault: true, order: 7 },
  { name: 'مواصلات ومشاوير', icon: '🛺', color: '#06B6D4', isDefault: true, order: 8 },
  { name: 'مستلزمات البيت والمنظفات', icon: '🧽', color: '#6366F1', isDefault: true, order: 9 },
  { name: 'ملابس ومستلزمات شخصية', icon: '👕', color: '#F43F5E', isDefault: true, order: 10 },
  { name: 'طوارئ ونثريات', icon: '🎁', color: '#A855F7', isDefault: true, order: 11 },
  // Savings category for vault deposits
  { name: 'تحويش/ادخار', icon: '🏦', color: '#0F766E', isDefault: true, order: 12 },
]

// Income payment methods
export const PAYMENT_METHODS = [
  { label: 'كاش (نقدي)', value: 'كاش' },
  { label: 'إنستاباي (InstaPay)', value: 'إنستاباي' },
  { label: 'فودافون كاش / محفظة', value: 'محفظة' },
  { label: 'تحويل بنكي', value: 'تحويل' },
]

// Default fixed commitments for Egyptian household
export const DEFAULT_FIXED_COMMITMENTS: Omit<FixedCommitment, 'id'>[] = [
  { name: 'إنترنت أرضي', amount: 0, categoryId: 'فواتير وإنترنت', paymentMethod: 'كاش', dueDate: 1, isActive: true, order: 1 },
  { name: 'كهرباء', amount: 0, categoryId: 'فواتير وإنترنت', paymentMethod: 'كاش', dueDate: 15, isActive: true, order: 2 },
  { name: 'غاز', amount: 0, categoryId: 'فواتير وإنترنت', paymentMethod: 'كاش', dueDate: 10, isActive: true, order: 3 },
  { name: 'مياه', amount: 0, categoryId: 'فواتير وإنترنت', paymentMethod: 'كاش', dueDate: 20, isActive: true, order: 4 },
  { name: 'دروس خصوصية', amount: 0, categoryId: 'دروس ومصاريف الأولاد', paymentMethod: 'كاش', dueDate: 5, isActive: true, order: 5 },
]

// Initialize default data
export async function initializeDatabase(): Promise<void> {
  const categoriesCount = await db.categories.count()
  if (categoriesCount === 0) {
    await db.categories.bulkAdd(DEFAULT_CATEGORIES.map((c, i) => ({ ...c, id: i + 1 })))
  }

  const carryOverSetting = await db.settings.get('carryOverEnabled')
  if (!carryOverSetting) {
    await db.settings.put({ key: 'carryOverEnabled', value: false })
  }

  // Initialize savings vault
  const vault = await db.savingsVault.toArray()
  if (vault.length === 0) {
    await db.savingsVault.put({
      id: 1,
      balance: 0,
      goalAmount: 0,
      goalName: '',
      updatedAt: new Date().toISOString(),
    })
  }

  // Initialize default fixed commitments
  const commitmentsCount = await db.fixedCommitments.count()
  if (commitmentsCount === 0) {
    await db.fixedCommitments.bulkAdd(DEFAULT_FIXED_COMMITMENTS.map((c, i) => ({ ...c, id: i + 1 })))
  }
}

// Transaction CRUD
export async function addTransaction(tx: Omit<Transaction, 'id'>): Promise<number> {
  return await db.transactions.add(tx as Transaction)
}

export async function updateTransaction(id: number, updates: Partial<Transaction>): Promise<number> {
  return await db.transactions.update(id, updates)
}

export async function deleteTransaction(id: number): Promise<void> {
  await db.transactions.delete(id)
}

export async function getTransactionsByMonth(monthKey: string): Promise<Transaction[]> {
  return await db.transactions
    .where('monthKey')
    .equals(monthKey)
    .reverse()
    .sortBy('timestamp')
}

export async function getAllTransactions(): Promise<Transaction[]> {
  return await db.transactions.orderBy('timestamp').reverse().toArray()
}

export async function getTransactionById(id: number): Promise<Transaction | undefined> {
  return await db.transactions.get(id)
}

// Settings
export async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const setting = await db.settings.get(key)
  return setting ? (setting.value as T) : defaultValue
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value })
}

// Categories
export async function getAllCategories(): Promise<Category[]> {
  return await db.categories.orderBy('order').toArray()
}

export async function addCategory(category: Omit<Category, 'id'>): Promise<number> {
  return await db.categories.add(category as Category)
}

export async function updateCategory(id: number, updates: Partial<Category>): Promise<number> {
  return await db.categories.update(id, updates)
}

export async function deleteCategory(id: number): Promise<void> {
  await db.categories.delete(id)
}

// Savings Vault
export async function getSavingsVault(): Promise<SavingsVault | undefined> {
  return await db.savingsVault.get(1)
}

export async function updateSavingsVault(updates: Partial<SavingsVault>): Promise<number> {
  return await db.savingsVault.update(1, { ...updates, updatedAt: new Date().toISOString() })
}

export async function addSavingsTransaction(tx: Omit<SavingsTransaction, 'id'>): Promise<number> {
  return await db.savingsTransactions.add(tx as SavingsTransaction)
}

export async function getSavingsTransactions(monthKey?: string): Promise<SavingsTransaction[]> {
  if (monthKey) {
    return await db.savingsTransactions.where('monthKey').equals(monthKey).reverse().sortBy('timestamp')
  }
  return await db.savingsTransactions.orderBy('timestamp').reverse().toArray()
}

// Quick Notes
export async function getQuickNotes(limit: number = 10): Promise<QuickNote[]> {
  return await db.quickNotes.orderBy('usageCount').reverse().limit(limit).toArray()
}

export async function addOrUpdateQuickNote(note: string, categoryId?: string): Promise<void> {
  const existing = await db.quickNotes.where('note').equalsIgnoreCase(note).first()
  if (existing) {
    await db.quickNotes.update(existing.id!, {
      usageCount: existing.usageCount + 1,
      lastUsed: new Date().toISOString(),
      categoryId: categoryId || existing.categoryId,
    })
  } else {
    await db.quickNotes.add({
      note,
      categoryId,
      usageCount: 1,
      lastUsed: new Date().toISOString(),
    } as QuickNote)
  }
}

export async function deleteQuickNote(id: number): Promise<void> {
  await db.quickNotes.delete(id)
}

// Fixed Commitments
export async function getFixedCommitments(): Promise<FixedCommitment[]> {
  return await db.fixedCommitments.where('isActive').equals(1).sortBy('order')
}

export async function getAllFixedCommitments(): Promise<FixedCommitment[]> {
  return await db.fixedCommitments.orderBy('order').toArray()
}

export async function addFixedCommitment(commitment: Omit<FixedCommitment, 'id'>): Promise<number> {
  return await db.fixedCommitments.add(commitment as FixedCommitment)
}

export async function updateFixedCommitment(id: number, updates: Partial<FixedCommitment>): Promise<number> {
  return await db.fixedCommitments.update(id, updates)
}

export async function deleteFixedCommitment(id: number): Promise<void> {
  await db.fixedCommitments.delete(id)
  // Also delete statuses for this commitment
  await db.fixedCommitmentStatuses.where('commitmentId').equals(id).delete()
}

export async function getFixedCommitmentStatus(commitmentId: number, monthKey: string): Promise<FixedCommitmentStatus | undefined> {
  return await db.fixedCommitmentStatuses
    .where('[commitmentId+monthKey]')
    .equals([commitmentId, monthKey])
    .first()
}

export async function setFixedCommitmentPaid(
  commitmentId: number,
  monthKey: string,
  isPaid: boolean,
  paidAmount?: number,
  transactionId?: number
): Promise<void> {
  const existing = await getFixedCommitmentStatus(commitmentId, monthKey)
  if (existing) {
    await db.fixedCommitmentStatuses.update(existing.id!, {
      isPaid,
      paidAmount,
      paidAt: isPaid ? new Date().toISOString() : undefined,
      transactionId,
    })
  } else {
    await db.fixedCommitmentStatuses.add({
      commitmentId,
      monthKey,
      isPaid,
      paidAmount,
      paidAt: isPaid ? new Date().toISOString() : undefined,
      transactionId,
    } as FixedCommitmentStatus)
  }
}

export async function getFixedCommitmentsWithStatus(monthKey: string): Promise<Array<FixedCommitment & { status?: FixedCommitmentStatus }>> {
  const commitments = await getFixedCommitments()
  const statuses = await db.fixedCommitmentStatuses.where('monthKey').equals(monthKey).toArray()
  const statusMap = new Map(statuses.map(s => [s.commitmentId, s]))
  
  return commitments.map(c => ({
    ...c,
    status: statusMap.get(c.id!),
  }))
}

// Export/Import
export async function exportData(): Promise<string> {
  const transactions = await db.transactions.toArray()
  const categories = await db.categories.toArray()
  const settings = await db.settings.toArray()
  const savingsVault = await db.savingsVault.toArray()
  const savingsTransactions = await db.savingsTransactions.toArray()
  const quickNotes = await db.quickNotes.toArray()
  const fixedCommitments = await db.fixedCommitments.toArray()
  const fixedCommitmentStatuses = await db.fixedCommitmentStatuses.toArray()
  
  return JSON.stringify({ 
    transactions, 
    categories, 
    settings,
    savingsVault,
    savingsTransactions,
    quickNotes,
    fixedCommitments,
    fixedCommitmentStatuses,
  }, null, 2)
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json)
  await db.transaction('rw', [
    db.transactions, 
    db.categories, 
    db.settings,
    db.savingsVault,
    db.savingsTransactions,
    db.quickNotes,
    db.fixedCommitments,
    db.fixedCommitmentStatuses,
  ], async () => {
    if (data.transactions) {
      await db.transactions.clear()
      await db.transactions.bulkAdd(data.transactions)
    }
    if (data.categories) {
      await db.categories.clear()
      await db.categories.bulkAdd(data.categories)
    }
    if (data.settings) {
      await db.settings.clear()
      await db.settings.bulkAdd(data.settings)
    }
    if (data.savingsVault) {
      await db.savingsVault.clear()
      await db.savingsVault.bulkAdd(data.savingsVault)
    }
    if (data.savingsTransactions) {
      await db.savingsTransactions.clear()
      await db.savingsTransactions.bulkAdd(data.savingsTransactions)
    }
    if (data.quickNotes) {
      await db.quickNotes.clear()
      await db.quickNotes.bulkAdd(data.quickNotes)
    }
    if (data.fixedCommitments) {
      await db.fixedCommitments.clear()
      await db.fixedCommitments.bulkAdd(data.fixedCommitments)
    }
    if (data.fixedCommitmentStatuses) {
      await db.fixedCommitmentStatuses.clear()
      await db.fixedCommitmentStatuses.bulkAdd(data.fixedCommitmentStatuses)
    }
  })
}

export async function clearMonthData(monthKey: string): Promise<void> {
  await db.transactions.where('monthKey').equals(monthKey).delete()
  await db.savingsTransactions.where('monthKey').equals(monthKey).delete()
  await db.fixedCommitmentStatuses.where('monthKey').equals(monthKey).delete()
}

// Backup reminder
export async function getLastBackupDate(): Promise<string | null> {
  const setting = await db.settings.get('lastBackupDate')
  return setting ? (setting.value as string) : null
}

export async function setLastBackupDate(date: string): Promise<void> {
  await db.settings.put({ key: 'lastBackupDate', value: date })
}