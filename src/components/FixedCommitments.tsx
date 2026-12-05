import { useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle, Calendar, AlertTriangle, Bell, X } from 'lucide-react'
import { formatEGP } from '../utils/format'
import { 
  setFixedCommitmentPaid, 
  addFixedCommitment, 
  updateFixedCommitment, 
  deleteFixedCommitment,
} from '../db/database'
import { useFixedCommitmentsWithStatus } from '../hooks/useTransactions'
import type { FixedCommitment } from '../types'

interface FixedCommitmentsProps {
  monthKey: string
  isOpen?: boolean
  onClose?: () => void
  isStandalone?: boolean
}

export function FixedCommitments({ monthKey, isOpen = true, onClose, isStandalone = false }: FixedCommitmentsProps) {
  if (!isOpen) return null
  const commitments = useFixedCommitmentsWithStatus(monthKey)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingCommitment, setEditingCommitment] = useState<FixedCommitment | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    categoryId: 'فواتير وإنترنت',
    paymentMethod: 'كاش',
    dueDate: 1,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const categories = [
    'فواتير وإنترنت',
    'دروس ومصاريف الأولاد',
    'صحة وأدوية',
    'مواصلات ومشاوير',
    'مستلزمات البيت والمنظفات',
    'طوارئ ونثريات',
  ]

  const paymentMethods = ['كاش', 'إنستاباي', 'محفظة', 'تحويل']

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseFloat(formData.amount.replace(/[^\d.]/g, ''))
    if (!formData.name.trim()) {
      setErrors({ name: 'يرجى إدخال اسم الالتزام' })
      return
    }
    if (!amount || amount < 0) {
      setErrors({ amount: 'يرجى إدخال مبلغ صحيح' })
      return
    }
    setErrors({})

    const data = {
      name: formData.name.trim(),
      amount,
      categoryId: formData.categoryId,
      paymentMethod: formData.paymentMethod,
      dueDate: formData.dueDate,
      isActive: true,
      order: Date.now(),
    }

    if (editingCommitment) {
      await updateFixedCommitment(editingCommitment.id!, data)
    } else {
      await addFixedCommitment(data)
    }

    resetForm()
  }

  const handleEdit = (commitment: FixedCommitment) => {
    setEditingCommitment(commitment)
    setFormData({
      name: commitment.name,
      amount: commitment.amount.toString(),
      categoryId: commitment.categoryId,
      paymentMethod: commitment.paymentMethod || 'كاش',
      dueDate: commitment.dueDate,
    })
    setShowAddForm(true)
  }

  const handleDelete = async (id: number) => {
    if (window.confirm('هل تريد حذف هذا الالتزام؟')) {
      await deleteFixedCommitment(id)
    }
  }

  const handleTogglePaid = async (commitment: FixedCommitment, isPaid: boolean) => {
    await setFixedCommitmentPaid(commitment.id!, monthKey, isPaid)
  }

  const handleConvertToExpense = async (commitment: FixedCommitment) => {
    // This would need to be handled by the parent component
    // For now, we'll just mark as paid
    await setFixedCommitmentPaid(commitment.id!, monthKey, true, commitment.amount)
    alert('تم تسجيل الدفع! يمكن إضافة تفاصيل أكثر من شاشة المصاريف.')
  }

  const resetForm = () => {
    setEditingCommitment(null)
    setFormData({
      name: '',
      amount: '',
      categoryId: 'فواتير وإنترنت',
      paymentMethod: 'كاش',
      dueDate: 1,
    })
    setShowAddForm(false)
    setErrors({})
  }

  const paidCount = commitments.filter(c => c.status?.isPaid).length
  const totalCount = commitments.length
  const totalExpected = commitments.reduce((sum, c) => sum + c.amount, 0)
  const totalPaid = commitments.filter(c => c.status?.isPaid).reduce((sum, c) => sum + (c.status?.paidAmount || c.amount), 0)

  if (!isStandalone) {
    return (
      <div className="bg-surface rounded-2xl shadow-card p-5 mb-4 border border-sand/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-primary flex items-center gap-2">
            <Bell className="w-5 h-5" />
            الالتزامات الشهرية الثابتة
          </h3>
          <button
            onClick={() => { resetForm(); setShowAddForm(true); }}
            className="p-2 rounded-xl hover:bg-sand transition-colors text-primary"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-2 mb-4 p-3 bg-sand/30 rounded-xl">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">{paidCount} / {totalCount}</p>
            <p className="text-xs text-slate-500">مدفوع</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-income">{formatEGP(totalPaid)}</p>
            <p className="text-xs text-slate-500">تم دفعه</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-expense">{formatEGP(totalExpected - totalPaid)}</p>
            <p className="text-xs text-slate-500">متبقي</p>
          </div>
        </div>

        {/* Commitments List */}
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {commitments.length === 0 ? (
            <div className="text-center py-6 text-slate-400">
              <Bell className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>لا توجد التزامات ثابتة</p>
              <p className="text-xs">اضغط + لإضافة فاتورة ثابتة</p>
            </div>
          ) : (
            commitments.map(commitment => {
              const isPaid = commitment.status?.isPaid
              const isOverdue = !isPaid && commitment.dueDate < new Date().getDate()
              
              return (
                <div
                  key={commitment.id}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                    isPaid ? 'bg-income/5 border border-income/20' : 'bg-sand/30 hover:bg-sand/50'
                  }`}
                >
                  <button
                    onClick={() => handleTogglePaid(commitment, !isPaid)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                      isPaid ? 'bg-income border-income' : 'border-sand/50 hover:border-primary'
                    }`}
                  >
                    {isPaid && <CheckCircle className="w-4 h-4 text-income" />}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`font-medium truncate ${isPaid ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                        {commitment.name}
                      </p>
                      {isOverdue && !isPaid && (
                        <AlertTriangle className="w-4 h-4 text-expense" aria-label="متأخر" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                      <span>{formatEGP(commitment.amount)}</span>
                      <span className="px-2 py-0.5 bg-white/50 rounded text-[10px]">{commitment.categoryId}</span>
                      <span className="px-2 py-0.5 bg-white/50 rounded text-[10px]">يوم {commitment.dueDate}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    {!isPaid && (
                      <button
                        onClick={() => handleConvertToExpense(commitment)}
                        className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                      >
                        تسجيل دفع
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(commitment)}
                      className="p-2 rounded-lg hover:bg-white transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-slate-500" />
                    </button>
                    <button
                      onClick={() => handleDelete(commitment.id!)}
                      className="p-2 rounded-lg hover:bg-white transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-expense" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Add/Edit Form */}
        {showAddForm && (
          <form onSubmit={handleSubmit} className="mt-4 bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in border border-primary/30">
            <h4 className="font-medium text-slate-800 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              {editingCommitment ? 'تعديل الالتزام' : 'إضافة التزام ثابت'}
            </h4>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="اسم الالتزام (مثال: فاتورة الإنترنت)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
            />
            {errors.name && <p className="text-xs text-expense">{errors.name}</p>}
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-500 block mb-1">المبلغ المتوقع</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0"
                  className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">يوم الاستحقاق</label>
                <select
                  value={formData.dueDate}
                  onChange={e => setFormData({ ...formData, dueDate: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>
            </div>
            {errors.amount && <p className="text-xs text-expense">{errors.amount}</p>}
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-500 block mb-1">الفئة</label>
                <select
                  value={formData.categoryId}
                  onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">طريقة الدفع</label>
                <select
                  value={formData.paymentMethod}
                  onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                >
                  {paymentMethods.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors"
              >
                {editingCommitment ? 'تحديث' : 'إضافة'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>
    )
  }

  // Standalone modal version
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full bg-surface rounded-t-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>

        <div className="flex items-center justify-between px-5 pb-3 border-b border-sand">
          <h3 className="text-xl font-bold text-primary flex items-center gap-2">
            <Bell className="w-5 h-5" />
            الالتزامات الشهرية الثابتة
          </h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-sand transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-5 pb-20">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2 p-3 bg-sand/30 rounded-xl">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{paidCount} / {totalCount}</p>
              <p className="text-xs text-slate-500">مدفوع</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-income">{formatEGP(totalPaid)}</p>
              <p className="text-xs text-slate-500">تم دفعه</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-expense">{formatEGP(totalExpected - totalPaid)}</p>
              <p className="text-xs text-slate-500">متبقي</p>
            </div>
          </div>

          {/* Commitments List */}
          <div className="space-y-2">
            {commitments.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Bell className="w-16 h-16 mx-auto mb-3 opacity-50" />
                <p className="text-lg font-medium">لا توجد التزامات ثابتة</p>
                <p className="text-sm">اضغط + لإضافة فاتورة ثابتة</p>
              </div>
            ) : (
              commitments.map(commitment => {
                const isPaid = commitment.status?.isPaid
                const isOverdue = !isPaid && commitment.dueDate < new Date().getDate()
                
                return (
                  <div
                    key={commitment.id}
                    className={`flex items-center gap-3 p-4 rounded-xl transition-colors ${
                      isPaid ? 'bg-income/5 border border-income/20' : 'bg-sand/30 hover:bg-sand/50'
                    }`}
                  >
                    <button
                      onClick={() => handleTogglePaid(commitment, !isPaid)}
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        isPaid ? 'bg-income border-income' : 'border-sand/50 hover:border-primary'
                      }`}
                    >
                      {isPaid && <CheckCircle className="w-5 h-5 text-income" />}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`font-medium truncate ${isPaid ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                          {commitment.name}
                        </p>
                        {isOverdue && !isPaid && (
                          <AlertTriangle className="w-5 h-5 text-expense" aria-label="متأخر" />
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                        <span className="font-medium">{formatEGP(commitment.amount)}</span>
                        <span className="px-2 py-0.5 bg-white/50 rounded text-xs">{commitment.categoryId}</span>
                        <span className="flex items-center gap-1 px-2 py-0.5 bg-white/50 rounded text-xs">
                          <Calendar className="w-3 h-3" />
                          {commitment.dueDate}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!isPaid && (
                        <button
                          onClick={() => handleConvertToExpense(commitment)}
                          className="px-4 py-2 rounded-lg bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors"
                        >
                          تسجيل دفع
                        </button>
                      )}
                      <button
                        onClick={() => handleEdit(commitment)}
                        className="p-2 rounded-lg hover:bg-white transition-colors"
                      >
                        <Edit2 className="w-5 h-5 text-slate-500" />
                      </button>
                      <button
                        onClick={() => handleDelete(commitment.id!)}
                        className="p-2 rounded-lg hover:bg-white transition-colors"
                      >
                        <Trash2 className="w-5 h-5 text-expense" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Add/Edit Form */}
          {showAddForm && (
            <form onSubmit={handleSubmit} className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in border border-primary/30">
              <h4 className="font-medium text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingCommitment ? 'تعديل الالتزام' : 'إضافة التزام ثابت'}
              </h4>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="اسم الالتزام (مثال: فاتورة الإنترنت)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                autoFocus
              />
              {errors.name && <p className="text-xs text-expense">{errors.name}</p>}
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500 block mb-1">المبلغ المتوقع</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">يوم الاستحقاق</label>
                  <select
                    value={formData.dueDate}
                    onChange={e => setFormData({ ...formData, dueDate: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                  >
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
              </div>
              {errors.amount && <p className="text-xs text-expense">{errors.amount}</p>}
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500 block mb-1">الفئة</label>
                  <select
                    value={formData.categoryId}
                    onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">طريقة الدفع</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                  >
                    {paymentMethods.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors"
                >
                  {editingCommitment ? 'تحديث' : 'إضافة'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}