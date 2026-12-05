import { formatInTimeZone, toZonedTime } from 'date-fns-tz'
import { ar } from 'date-fns/locale'
import { MONTH_NAMES_AR, DAY_NAMES_AR } from '../constants/categories'
import type { Transaction, MonthlySummary, SavingsTransaction } from '../types'

const EGYPT_TZ = 'Africa/Cairo'

export function formatEGP(amount: number): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount).replace('EGP', 'ج.م').trim()
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('ar-EG').format(amount)
}

export function parseEGPInput(value: string): number {
  const cleaned = value.replace(/[^\d.]/g, '')
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

export function getMonthKey(date: Date = new Date()): string {
  const zoned = toZonedTime(date, EGYPT_TZ)
  return formatInTimeZone(zoned, EGYPT_TZ, 'yyyy-MM')
}

export function getMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number)
  return `${MONTH_NAMES_AR[month - 1]} ${year}`
}

export function formatDateLabel(date: Date): string {
  const zoned = toZonedTime(date, EGYPT_TZ)
  const today = toZonedTime(new Date(), EGYPT_TZ)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const isToday = zoned.toDateString() === today.toDateString()
  const isYesterday = zoned.toDateString() === yesterday.toDateString()

  if (isToday) return 'اليوم'
  if (isYesterday) return 'أمس'

  const dayName = DAY_NAMES_AR[zoned.getDay()]
  const day = zoned.getDate()
  const month = MONTH_NAMES_AR[zoned.getMonth()]
  return `${dayName} ${day} ${month}`
}

export function formatTime(date: Date): string {
  const zoned = toZonedTime(date, EGYPT_TZ)
  return formatInTimeZone(zoned, EGYPT_TZ, 'h:mm a', { locale: ar }).replace('AM', 'ص').replace('PM', 'م')
}

export function formatDateTimeLocal(date: Date): string {
  const zoned = toZonedTime(date, EGYPT_TZ)
  return formatInTimeZone(zoned, EGYPT_TZ, "yyyy-MM-dd'T'HH:mm")
}

export function parseDateTimeLocal(value: string): Date {
  return new Date(value)
}

export function getCurrentDateTimeLocal(): string {
  return formatDateTimeLocal(new Date())
}

export function calculateMonthlySummary(transactions: Transaction[], carriedOver: number = 0): MonthlySummary {
  const income = transactions.filter(t => t.type === 'income')
  const expenses = transactions.filter(t => t.type === 'expense')

  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0) + carriedOver
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0)
  const remaining = totalIncome - totalExpense

  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
  const dailyAverage = totalExpense / Math.max(1, daysInMonth)

  const categoryMap = new Map<string, { total: number; name: string; icon: string; color: string }>()

  expenses.forEach(t => {
    const catId = t.categoryId || 'غير مصنف'
    const existing = categoryMap.get(catId) || { total: 0, name: catId, icon: '📦', color: '#6B7280' }
    existing.total += t.amount
    categoryMap.set(catId, existing)
  })

  const expenseByCategory: MonthlySummary['expenseByCategory'] = Array.from(categoryMap.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.name,
      icon: data.icon,
      color: data.color,
      total: data.total,
      percentage: totalExpense > 0 ? (data.total / totalExpense) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)

  return {
    totalIncome,
    totalExpense,
    remaining,
    carriedOver,
    dailyAverage,
    expenseByCategory,
  }
}

export function getBalanceStatus(percentageSpent: number): 'good' | 'warning' | 'danger' {
  if (percentageSpent >= 90) return 'danger'
  if (percentageSpent >= 70) return 'warning'
  return 'good'
}

export function generateWhatsAppSummary(summary: MonthlySummary, monthLabel: string): string {
  const lines = [
    `📊 *ملخص مصروف البيت - ${monthLabel}*`,
    '',
    `💰 *إجمالي المستلم:* ${formatEGP(summary.totalIncome)}`,
    `💸 *إجمالي المصروف:* ${formatEGP(summary.totalExpense)}`,
    `${summary.carriedOver > 0 ? `🔄 *مرحل من الشهر السابق:* ${formatEGP(summary.carriedOver)}` : ''}`,
    `💚 *المتبقي:* ${formatEGP(summary.remaining)}`,
    '',
    `📈 *متوسط الصرف اليومي:* ${formatEGP(summary.dailyAverage)}`,
    '',
    '*التفصيل حسب الفئة:*',
  ]

  summary.expenseByCategory.forEach(cat => {
    lines.push(`• ${cat.icon} ${cat.categoryName}: ${formatEGP(cat.total)} (${cat.percentage.toFixed(1)}%)`)
  })

  lines.push('')
  lines.push('---')
  lines.push('📱 تطبيق "مصروف البيت"')

  return lines.filter(l => l !== '' || l === '').join('\n')
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export async function shareSummary(summary: MonthlySummary, monthLabel: string): Promise<boolean> {
  const text = generateWhatsAppSummary(summary, monthLabel)
  
  if (navigator.share) {
    try {
      await navigator.share({
        title: `ملخص مصروف البيت - ${monthLabel}`,
        text,
      })
      return true
    } catch {
      // User cancelled or error
    }
  }
  
  return await copyToClipboard(text)
}

export function downloadJSON(data: string, filename: string): void {
  const blob = new Blob([data], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function validateAmount(amount: number): boolean {
  return amount > 0 && Number.isFinite(amount)
}

export function getStatusColor(status: 'good' | 'warning' | 'danger'): string {
  switch (status) {
    case 'good': return '#059669'
    case 'warning': return '#D97706'
    case 'danger': return '#E11D48'
  }
}

// Mask amount for privacy
export function maskAmount(amount: number): string {
  const formatted = formatNumber(Math.abs(amount))
  return formatted.replace(/\d/g, '•') + ' ج.م'
}

// PDF Export
export async function exportToPDF(
  summary: MonthlySummary,
  monthLabel: string,
  transactions: Transaction[],
  savingsVault?: { balance: number; goalAmount: number; goalName: string } | null
): Promise<void> {
  // Dynamic import to avoid SSR issues
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  
  // Add Cairo font support - use built-in helvetica for Arabic (limited support)
  // For better Arabic support, we'd need to add a custom font
  
  // Title
  doc.setFontSize(20)
  doc.setTextColor(15, 118, 110) // Teal
  doc.text('ملخص مصروف البيت', 105, 20, { align: 'center' })
  
  doc.setFontSize(14)
  doc.setTextColor(100)
  doc.text(monthLabel, 105, 28, { align: 'center' })
  
  // Summary box
  doc.setFontSize(11)
  let yPos = 40
  
  const addSummaryLine = (label: string, value: string, color?: [number, number, number]) => {
    if (color) doc.setTextColor(...color)
    else doc.setTextColor(50)
    doc.text(label, 20, yPos)
    doc.text(value, 190, yPos, { align: 'right' })
    yPos += 8
  }
  
  addSummaryLine('إجمالي المستلم:', formatEGP(summary.totalIncome), [5, 150, 105])
  addSummaryLine('إجمالي المصروف:', formatEGP(summary.totalExpense), [225, 29, 72])
  if (summary.carriedOver > 0) {
    addSummaryLine('مرحل من الشهر السابق:', formatEGP(summary.carriedOver), [139, 92, 246])
  }
  addSummaryLine('المتبقي:', formatEGP(summary.remaining), summary.remaining >= 0 ? [5, 150, 105] : [225, 29, 72])
  yPos += 4
  addSummaryLine('متوسط الصرف اليومي:', formatEGP(summary.dailyAverage))
  
  // Savings vault info
  if (savingsVault && savingsVault.balance > 0) {
    yPos += 4
    doc.setFontSize(12)
    doc.setTextColor(15, 118, 110)
    doc.text('صندوق التحويش', 105, yPos, { align: 'center' })
    yPos += 8
    addSummaryLine('الرصيد الحالي:', formatEGP(savingsVault.balance), [15, 118, 110])
    if (savingsVault.goalAmount > 0) {
      const progress = ((savingsVault.balance / savingsVault.goalAmount) * 100).toFixed(1)
      addSummaryLine(`الهدف (${savingsVault.goalName}):`, `${formatEGP(savingsVault.goalAmount)} (${progress}%)`, [15, 118, 110])
    }
  }
  
  yPos += 6
  
  // Category breakdown table
  if (summary.expenseByCategory.length > 0) {
    doc.setFontSize(12)
    doc.setTextColor(15, 118, 110)
    doc.text('تفصيل المصاريف حسب الفئة', 105, yPos, { align: 'center' })
    yPos += 8
    
    const catData = summary.expenseByCategory.map((cat, i) => [
      i + 1,
      cat.categoryName,
      formatEGP(cat.total),
      cat.percentage.toFixed(1) + '%',
    ])
    
    autoTable(doc, {
      startY: yPos,
      head: [['#', 'الفئة', 'المبلغ', 'النسبة']],
      body: catData,
      theme: 'striped',
      headStyles: { fillColor: [15, 118, 110], fontStyle: 'bold', halign: 'right' },
      styles: { font: 'helvetica', halign: 'right', cellPadding: 3 },
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'center' } },
      margin: { left: 20, right: 20 },
    })
    
    yPos = (doc as any).lastAutoTable.finalY + 10
  }
  
  // Transactions table
  if (transactions.length > 0) {
    doc.addPage()
    yPos = 20
    
    doc.setFontSize(14)
    doc.setTextColor(15, 118, 110)
    doc.text('سجل المعاملات', 105, yPos, { align: 'center' })
    yPos += 10
    
    const txData = transactions.map((tx, i) => [
      i + 1,
      formatDateLabel(new Date(tx.timestamp)),
      formatTime(new Date(tx.timestamp)),
      tx.type === 'income' ? 'مستلم' : (tx.categoryId || 'غير مصنف'),
      tx.note || '-',
      tx.type === 'income' ? '+' + formatEGP(tx.amount) : '-' + formatEGP(tx.amount),
    ])
    
    autoTable(doc, {
      startY: yPos,
      head: [['#', 'التاريخ', 'الوقت', 'النوع/الفئة', 'ملاحظة', 'المبلغ']],
      body: txData,
      theme: 'striped',
      headStyles: { fillColor: [15, 118, 110], fontStyle: 'bold', halign: 'right' },
      styles: { font: 'helvetica', halign: 'right', cellPadding: 2, fontSize: 8 },
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 5: { halign: 'right' } },
      margin: { left: 10, right: 10 },
    })
  }
  
  // Footer
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`صفحة ${i} من ${pageCount} - تطبيق "مصروف البيت"`, 105, 290, { align: 'center' })
  }
  
  doc.save(`masrouf-${monthLabel.replace(' ', '-')}.pdf`)
}

// Excel Export
export async function exportToExcel(
  summary: MonthlySummary,
  monthLabel: string,
  transactions: Transaction[],
  savingsVault?: { balance: number; goalAmount: number; goalName: string } | null,
  savingsTransactions?: SavingsTransaction[],
  fixedCommitments?: Array<{ name: string; amount: number; categoryId: string; dueDate: number; isPaid?: boolean }>
): Promise<void> {
  const XLSX = await import('xlsx')
  
  const workbook = XLSX.utils.book_new()
  
  // Sheet 1: Summary
  const summaryData = [
    ['ملخص مصروف البيت', monthLabel],
    ['', ''],
    ['إجمالي المستلم', summary.totalIncome],
    ['إجمالي المصروف', summary.totalExpense],
    ['مرحل من الشهر السابق', summary.carriedOver],
    ['المتبقي', summary.remaining],
    ['متوسط الصرف اليومي', summary.dailyAverage],
    ['', ''],
    ['تفصيل المصاريف حسب الفئة', '', '', ''],
    ['الفئة', 'المبلغ', 'النسبة', ''],
  ]
  
  summary.expenseByCategory.forEach(cat => {
    summaryData.push([cat.categoryName, String(cat.total), cat.percentage.toFixed(1) + '%', ''])
  })
  
  if (savingsVault && savingsVault.balance > 0) {
    summaryData.push(['', '', '', ''])
    summaryData.push(['صندوق التحويش', '', '', ''])
    summaryData.push(['الرصيد الحالي', String(savingsVault.balance), '', ''])
    if (savingsVault.goalAmount > 0) {
      const progress = ((savingsVault.balance / savingsVault.goalAmount) * 100).toFixed(1)
      summaryData.push([`الهدف (${savingsVault.goalName})`, String(savingsVault.goalAmount), progress + '%', ''])
    }
  }
  
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'الملخص')
  
  // Sheet 2: Transactions
  if (transactions.length > 0) {
    const txData = [
      ['#', 'التاريخ', 'الوقت', 'النوع', 'الفئة', 'طريقة الدفع', 'ملاحظة', 'المبلغ', 'الشهر'],
    ]
    
    transactions.forEach((tx, i) => {
      txData.push([
        String(i + 1),
        formatDateLabel(new Date(tx.timestamp)),
        formatTime(new Date(tx.timestamp)),
        tx.type === 'income' ? 'مستلم' : 'مصروف',
        tx.categoryId || '',
        tx.paymentMethod || '',
        tx.note || '',
        String(tx.type === 'income' ? tx.amount : -tx.amount),
        tx.monthKey,
      ])
    })
    
    const txSheet = XLSX.utils.aoa_to_sheet(txData)
    XLSX.utils.book_append_sheet(workbook, txSheet, 'المعاملات')
  }
  
  // Sheet 3: Savings Transactions
  if (savingsTransactions && savingsTransactions.length > 0) {
    const savingsData = [
      ['#', 'التاريخ', 'النوع', 'المبلغ', 'ملاحظة', 'الشهر'],
    ]
    
    savingsTransactions.forEach((tx, i) => {
      savingsData.push([
        String(i + 1),
        formatDateLabel(new Date(tx.timestamp)),
        tx.type === 'deposit' ? 'إيداع' : 'سحب',
        String(tx.amount),
        tx.note,
        tx.monthKey,
      ])
    })
    
    const savingsSheet = XLSX.utils.aoa_to_sheet(savingsData)
    XLSX.utils.book_append_sheet(workbook, savingsSheet, 'التحويش')
  }
  
  // Sheet 4: Fixed Commitments
  if (fixedCommitments && fixedCommitments.length > 0) {
    const fcData = [
      ['#', 'الالتزام', 'المبلغ المتوقع', 'الفئة', 'تاريخ الاستحقاق', 'الحالة'],
    ]
    
    fixedCommitments.forEach((fc, i) => {
      fcData.push([
        String(i + 1),
        fc.name,
        String(fc.amount),
        fc.categoryId,
        String(fc.dueDate),
        fc.isPaid ? 'مدفوع' : 'معلق',
      ])
    })
    
    const fcSheet = XLSX.utils.aoa_to_sheet(fcData)
    XLSX.utils.book_append_sheet(workbook, fcSheet, 'الالتزامات الثابتة')
  }
  
  XLSX.writeFile(workbook, `masrouf-${monthLabel.replace(' ', '-')}.xlsx`)
}