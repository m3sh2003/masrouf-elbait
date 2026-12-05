import { useState, useEffect, useRef } from 'react'
import { X, Save, Calendar, Clock, Tag, Wallet, CreditCard, Smartphone, Banknote, Clock as ClockIcon } from 'lucide-react'
import { getCurrentDateTimeLocal, parseEGPInput, validateAmount, formatDateTimeLocal, parseDateTimeLocal } from '../utils/format'
import { getAllCategoriesWithDefaults, PAYMENT_METHOD_OPTIONS } from '../constants/categories'
import { addOrUpdateQuickNote } from '../db/database'
import { useQuickNotes } from '../hooks/useTransactions'
import type { Category, Transaction } from '../types'

interface TransactionModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: Omit<Transaction, 'id' | 'monthKey'> & { monthKey: string }) => void
  initialData?: Transaction | null
  type: 'income' | 'expense'
  categories: Category[]
  monthKey: string
}

const PAYMENT_METHOD_ICONS: Record<string, typeof Wallet> = {
  'كاش': Wallet,
  'إنستاباي': Smartphone,
  'محفظة': CreditCard,
  'تحويل': Banknote,
}

export function TransactionModal({ isOpen, onClose, onSave, initialData, type, categories, monthKey }: TransactionModalProps) {
  const [amount, setAmount] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>()
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('كاش')
  const [note, setNote] = useState('')
  const [timestamp, setTimestamp] = useState(getCurrentDateTimeLocal())
  const [showDateTimePicker, setShowDateTimePicker] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const amountInputRef = useRef<HTMLInputElement>(null)
  const isEditing = !!initialData

  // Quick notes for expense type
  const quickNotes = useQuickNotes(5)

  // Initialize form with initial data
  useEffect(() => {
    if (initialData) {
      setAmount(formatNumber(initialData.amount))
      setSelectedCategory(initialData.categoryId)
      setSelectedPaymentMethod(initialData.paymentMethod || 'كاش')
      setNote(initialData.note || '')
      setTimestamp(formatDateTimeLocal(new Date(initialData.timestamp)))
    } else {
      setAmount('')
      setSelectedCategory(undefined)
      setSelectedPaymentMethod('كاش')
      setNote('')
      setTimestamp(getCurrentDateTimeLocal())
    }
    setErrors({})
    setShowDateTimePicker(false)
  }, [initialData, isOpen])

  // Focus amount input when modal opens
  useEffect(() => {
    if (isOpen && amountInputRef.current) {
      setTimeout(() => amountInputRef.current?.focus(), 100)
    }
  }, [isOpen])

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(num)
  }

  const handleAmountChange = (value: string) => {
    const cleaned = value.replace(/[^\d.]/g, '')
    const parts = cleaned.split('.')
    if (parts.length > 2) {
      setAmount(parts[0] + '.' + parts.slice(1).join(''))
    } else {
      setAmount(cleaned)
    }
    if (errors.amount) setErrors(prev => ({ ...prev, amount: '' }))
  }

  const handleNoteChange = (value: string) => {
    setNote(value)
    if (errors.note) setErrors(prev => ({ ...prev, note: '' }))
  }

  const handleQuickNoteSelect = (quickNote: { note: string; categoryId?: string }) => {
    setNote(quickNote.note)
    if (quickNote.categoryId && type === 'expense') {
      setSelectedCategory(quickNote.categoryId)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    const numAmount = parseEGPInput(amount)
    
    if (!validateAmount(numAmount)) {
      newErrors.amount = 'يرجى إدخال مبلغ صحيح أكبر من صفر'
    }
    
    if (type === 'expense' && !selectedCategory) {
      newErrors.category = 'يرجى اختيار فئة للمصروف'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm()) return

    const numAmount = parseEGPInput(amount)
    const txData: Omit<Transaction, 'id' | 'monthKey'> & { monthKey: string } = {
      type,
      amount: numAmount,
      categoryId: type === 'expense' ? selectedCategory : undefined,
      paymentMethod: type === 'income' ? selectedPaymentMethod : undefined,
      note: note.trim(),
      timestamp: parseDateTimeLocal(timestamp).toISOString(),
      monthKey,
    }

    // Save quick note for future suggestions
    if (note.trim() && type === 'expense') {
      await addOrUpdateQuickNote(note.trim(), selectedCategory)
    }

    onSave(txData)
    onClose()
  }

  if (!isOpen) return null

  const allCategories = getAllCategoriesWithDefaults(categories)

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full bg-surface rounded-t-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Handle bar */}
        <div className="flex items-center justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 border-b border-sand">
          <h3 className="text-xl font-bold text-primary">
            {isEditing ? 'تعديل' : type === 'expense' ? 'تسجيل مصروف' : 'استلام مصروف'}
          </h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-sand transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-5 pb-20">
          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {type === 'expense' ? 'المبلغ (ج.م)' : 'المبلغ المستلم (ج.م)'}
            </label>
            <div className="relative">
              <input
                ref={amountInputRef}
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={e => handleAmountChange(e.target.value)}
                placeholder="0.00"
                className={`w-full text-right text-3xl font-bold py-4 px-5 rounded-xl border-2 bg-sand/30 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all ${
                  errors.amount ? 'border-expense' : 'border-sand'
                }`}
                autoComplete="off"
              />
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xl text-slate-400 font-medium">ج.م</span>
            </div>
            {errors.amount && <p className="text-xs text-expense mt-1.5">{errors.amount}</p>}
          </div>

          {/* Category Selection (Expense only) */}
          {type === 'expense' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Tag className="w-5 h-5" style={{ color: '#0F766E' }} />
                الفئة
              </label>
              {errors.category && <p className="text-xs text-expense mb-2">{errors.category}</p>}
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {allCategories.map(cat => (
                  <button
                    key={cat.name}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`p-3 rounded-xl text-center transition-all duration-200 flex flex-col items-center gap-2 ${
                      selectedCategory === cat.name
                        ? 'ring-2 ring-offset-2 border-2'
                        : 'bg-sand/30 hover:bg-sand/50'
                    }`}
                    style={{
                      borderColor: selectedCategory === cat.name ? cat.color : 'transparent',
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      {cat.icon}
                    </div>
                    <span className="text-sm font-medium text-slate-700 truncate w-full">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Payment Method (Income only) */}
          {type === 'income' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Wallet className="w-5 h-5" style={{ color: '#0F766E' }} />
                طريقة الاستلام
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHOD_OPTIONS.map(method => {
                  const IconComponent = PAYMENT_METHOD_ICONS[method.value]
                  return (
                    <button
                      key={method.value}
                      onClick={() => setSelectedPaymentMethod(method.value)}
                      className={`px-4 py-3 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                        selectedPaymentMethod === method.value
                          ? 'bg-primary text-white shadow-lg'
                          : 'bg-sand/30 hover:bg-sand/50 text-slate-700'
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                      {method.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Note with Quick Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">ملاحظة (اختياري)</label>
            <textarea
              value={note}
              onChange={e => handleNoteChange(e.target.value)}
              placeholder={type === 'expense' ? 'مثال: فرخة وخضار من السوق' : 'مثال: مصروف الأسبوع الأول'}
              rows={2}
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 bg-sand/30 resize-none text-slate-800 placeholder-slate-400"
            />
            {errors.note && <p className="text-xs text-expense mt-1">{errors.note}</p>}
            
            {/* Quick Notes Suggestions */}
            {type === 'expense' && quickNotes.length > 0 && note.trim() === '' && (
              <div className="mt-3">
                <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                  <ClockIcon className="w-3 h-3" />
                  ملاحظات سريعة:
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickNotes.map((qn, _i) => (
                    <button
                      key={qn.id}
                      onClick={() => handleQuickNoteSelect(qn)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-sand/50 hover:bg-sand/70 text-slate-700 transition-colors whitespace-nowrap"
                    >
                      {qn.note}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Date & Time */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Calendar className="w-5 h-5" style={{ color: '#0F766E' }} />
                التاريخ والوقت
              </span>
              <button
                type="button"
                onClick={() => setShowDateTimePicker(!showDateTimePicker)}
                className="text-sm text-primary font-medium hover:underline"
              >
                {showDateTimePicker ? 'إخفاء' : 'تعديل'}
              </button>
            </label>
            
            <div className="bg-sand/30 rounded-xl p-3">
              <div className="flex items-center gap-3 text-sm text-slate-600 mb-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(timestamp).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {new Date(timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true }).replace('ص', 'ص').replace('م', 'م')}
                </span>
              </div>
              
              {showDateTimePicker && (
                <input
                  type="datetime-local"
                  value={timestamp}
                  onChange={e => setTimestamp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                />
              )}
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            className="w-full py-4 rounded-xl font-bold text-lg text-white transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
            style={{
              backgroundColor: type === 'expense' ? '#E11D48' : '#059669',
            }}
          >
            {type === 'expense' ? (
              <>
                <Save className="w-5 h-5" />
                حفظ المصروف
              </>
            ) : (
              <>
                <Wallet className="w-5 h-5" />
                إضافة للرصيد
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}