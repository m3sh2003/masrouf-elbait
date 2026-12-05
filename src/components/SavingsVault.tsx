import { useState } from 'react'
import { Eye, EyeOff, Target, PiggyBank, ArrowDown, ArrowUp, X } from 'lucide-react'
import { formatEGP, maskAmount } from '../utils/format'
import { updateSavingsVault, addSavingsTransaction } from '../db/database'
import { useSavingsVault } from '../hooks/useTransactions'
import type { SavingsVault } from '../types'

interface SavingsVaultProps {
  isOpen?: boolean
  onClose?: () => void
  isStandalone?: boolean
}

export function SavingsVault({ isOpen = true, onClose, isStandalone = false }: SavingsVaultProps) {
  if (!isOpen) return null
  
  const vault = useSavingsVault()
  const [showAmount, setShowAmount] = useState(true)
  const [goalAmount, setGoalAmount] = useState<string>('')
  const [goalName, setGoalName] = useState<string>('')
  const [depositAmount, setDepositAmount] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [depositNote, setDepositNote] = useState('')
  const [withdrawNote, setWithdrawNote] = useState('')
  const [showDeposit, setShowDeposit] = useState(false)
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [showGoal, setShowGoal] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const balance = vault?.balance || 0
  const currentGoalAmount = vault?.goalAmount || 0
  const currentGoalName = vault?.goalName || ''

  const progress = currentGoalAmount > 0 ? Math.min(100, (balance / currentGoalAmount) * 100) : 0

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount.replace(/[^\d.]/g, ''))
    if (!amount || amount <= 0) {
      setErrors({ deposit: 'يرجى إدخال مبلغ صحيح' })
      return
    }
    setErrors({})
    
    await updateSavingsVault({ balance: balance + amount })
    await addSavingsTransaction({
      type: 'deposit',
      amount,
      note: depositNote.trim() || 'إيداع في التحويش',
      timestamp: new Date().toISOString(),
      monthKey: new Date().toISOString().slice(0, 7),
    })
    
    setDepositAmount('')
    setDepositNote('')
    setShowDeposit(false)
  }

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount.replace(/[^\d.]/g, ''))
    if (!amount || amount <= 0) {
      setErrors({ withdraw: 'يرجى إدخال مبلغ صحيح' })
      return
    }
    if (amount > balance) {
      setErrors({ withdraw: 'الرصيد غير كافٍ' })
      return
    }
    setErrors({})
    
    await updateSavingsVault({ balance: balance - amount })
    await addSavingsTransaction({
      type: 'withdraw',
      amount,
      note: withdrawNote.trim() || 'سحب من التحويش',
      timestamp: new Date().toISOString(),
      monthKey: new Date().toISOString().slice(0, 7),
    })
    
    setWithdrawAmount('')
    setWithdrawNote('')
    setShowWithdraw(false)
  }

  const handleSetGoal = async () => {
    const amount = parseFloat(goalAmount.replace(/[^\d.]/g, ''))
    if (amount && amount <= 0) {
      setErrors({ goal: 'يرجى إدخال مبلغ صحيح' })
      return
    }
    setErrors({})
    
    await updateSavingsVault({ 
      goalAmount: amount || 0,
      goalName: goalName.trim() || currentGoalName,
    })
    
    setGoalAmount('')
    setGoalName('')
    setShowGoal(false)
  }

  const handleClearGoal = async () => {
    await updateSavingsVault({ goalAmount: 0, goalName: '' })
  }

  const displayBalance = showAmount ? formatEGP(balance) : maskAmount(balance)
  const displayGoal = currentGoalAmount > 0 ? (showAmount ? formatEGP(currentGoalAmount) : maskAmount(currentGoalAmount)) : ''

  if (!isStandalone) {
    return (
      <div className="bg-surface rounded-2xl shadow-card p-5 mb-4 border border-sand/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-primary flex items-center gap-2">
            <PiggyBank className="w-5 h-5" />
            صندوق التحويش / الادخار
          </h3>
          <button
            onClick={() => setShowAmount(!showAmount)}
            className="p-2 rounded-xl hover:bg-sand transition-colors"
            aria-label={showAmount ? 'إخفاء المبلغ' : 'إظهار المبلغ'}
          >
            {showAmount ? <EyeOff className="w-5 h-5 text-slate-500" /> : <Eye className="w-5 h-5 text-slate-500" />}
          </button>
        </div>

        {/* Balance Card */}
        <div className="bg-sand/30 rounded-xl p-5 mb-4">
          <p className="text-sm text-slate-500 mb-1">الرصيد الحالي</p>
          <p className="text-3xl font-bold tabular-nums text-primary">{displayBalance}</p>
        </div>

        {/* Goal Progress */}
        {currentGoalAmount > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm text-slate-500 mb-2">
              <span>{currentGoalName || 'الهدف'}: {displayGoal}</span>
              <span>{progress.toFixed(1)}%</span>
            </div>
            <div className="h-3 rounded-full bg-sand overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out bg-primary"
                style={{ width: `${progress}%` }}
              />
            </div>
            {progress >= 100 && (
              <p className="text-xs text-primary mt-1 text-center font-medium">🎉 مبروك! تم تحقيق الهدف</p>
            )}
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button
            onClick={() => { setShowDeposit(true); setShowWithdraw(false); setShowGoal(false); }}
            className="py-3 rounded-xl bg-income/10 border border-income/30 text-income font-medium hover:bg-income/20 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowDown className="w-5 h-5" />
            إيداع
          </button>
          <button
            onClick={() => { setShowWithdraw(true); setShowDeposit(false); setShowGoal(false); }}
            className="py-3 rounded-xl bg-expense/10 border border-expense/30 text-expense font-medium hover:bg-expense/20 transition-colors flex items-center justify-center gap-2"
            disabled={balance <= 0}
          >
            <ArrowUp className="w-5 h-5" />
            سحب
          </button>
          <button
            onClick={() => { setShowGoal(true); setShowDeposit(false); setShowWithdraw(false); setGoalAmount(String(currentGoalAmount)); setGoalName(currentGoalName); }}
            className="py-3 rounded-xl bg-primary/10 border border-primary/30 text-primary font-medium hover:bg-primary/20 transition-colors flex items-center justify-center gap-2"
          >
            <Target className="w-5 h-5" />
            هدف
          </button>
        </div>

        {/* Deposit Form */}
        {showDeposit && (
          <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in">
            <h4 className="font-medium text-slate-800 flex items-center gap-2 text-income">
              <ArrowDown className="w-5 h-5" />
              إيداع في التحويش
            </h4>
            <input
              type="text"
              inputMode="decimal"
              value={depositAmount}
              onChange={e => setDepositAmount(e.target.value)}
              placeholder="المبلغ (ج.م)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
            />
            {errors.deposit && <p className="text-xs text-expense">{errors.deposit}</p>}
            <input
              type="text"
              value={depositNote}
              onChange={e => setDepositNote(e.target.value)}
              placeholder="ملاحظة (اختياري)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
            />
            <div className="flex gap-2">
              <button
                onClick={handleDeposit}
                className="flex-1 py-3 rounded-xl bg-income text-white font-medium hover:bg-income/90 transition-colors"
              >
                تأكيد الإيداع
              </button>
              <button
                onClick={() => setShowDeposit(false)}
                className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Withdraw Form */}
        {showWithdraw && (
          <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in">
            <h4 className="font-medium text-slate-800 flex items-center gap-2 text-expense">
              <ArrowUp className="w-5 h-5" />
              سحب من التحويش
            </h4>
            <p className="text-xs text-slate-500">المتاح: {showAmount ? formatEGP(balance) : maskAmount(balance)}</p>
            <input
              type="text"
              inputMode="decimal"
              value={withdrawAmount}
              onChange={e => setWithdrawAmount(e.target.value)}
              placeholder="المبلغ (ج.م)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
            />
            {errors.withdraw && <p className="text-xs text-expense">{errors.withdraw}</p>}
            <input
              type="text"
              value={withdrawNote}
              onChange={e => setWithdrawNote(e.target.value)}
              placeholder="ملاحظة (اختياري)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
            />
            <div className="flex gap-2">
              <button
                onClick={handleWithdraw}
                className="flex-1 py-3 rounded-xl bg-expense text-white font-medium hover:bg-expense/90 transition-colors"
              >
                تأكيد السحب
              </button>
              <button
                onClick={() => setShowWithdraw(false)}
                className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Goal Form */}
        {showGoal && (
          <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in">
            <h4 className="font-medium text-slate-800 flex items-center gap-2 text-primary">
              <Target className="w-5 h-5" />
              {currentGoalAmount > 0 ? 'تعديل الهدف' : 'تعيين هدف جديد'}
            </h4>
            <input
              type="text"
              inputMode="decimal"
              value={goalAmount}
              onChange={e => setGoalAmount(e.target.value)}
              placeholder="مبلغ الهدف (ج.م) - اترك فارغاً للإلغاء"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
            />
            {errors.goal && <p className="text-xs text-expense">{errors.goal}</p>}
            <input
              type="text"
              value={goalName}
              onChange={e => setGoalName(e.target.value)}
              placeholder="اسم الهدف (مثال: جهاز، مصاريف مدارس، العيد)"
              className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSetGoal}
                className="flex-1 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors"
              >
                حفظ الهدف
              </button>
              <button
                onClick={currentGoalAmount > 0 ? handleClearGoal : () => setShowGoal(false)}
                className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
              >
                {currentGoalAmount > 0 ? 'إلغاء الهدف' : 'إلغاء'}
              </button>
            </div>
          </div>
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
            <PiggyBank className="w-5 h-5" />
            صندوق التحويش / الادخار
          </h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-sand transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-5 pb-20">
          {/* Balance Card */}
          <div className="bg-sand/30 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-slate-500">الرصيد الحالي</p>
              <button
                onClick={() => setShowAmount(!showAmount)}
                className="p-2 rounded-xl hover:bg-sand transition-colors"
                aria-label={showAmount ? 'إخفاء المبلغ' : 'إظهار المبلغ'}
              >
                {showAmount ? <EyeOff className="w-5 h-5 text-slate-500" /> : <Eye className="w-5 h-5 text-slate-500" />}
              </button>
            </div>
            <p className="text-4xl font-bold tabular-nums text-primary">{displayBalance}</p>
          </div>

          {/* Goal Progress */}
          {currentGoalAmount > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-slate-600">{currentGoalName || 'الهدف'}: <span className="font-bold text-primary">{displayGoal}</span></span>
                <span className="font-bold text-primary">{progress.toFixed(1)}%</span>
              </div>
              <div className="h-4 rounded-full bg-sand overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out bg-primary"
                  style={{ width: `${progress}%` }}
                />
              </div>
              {progress >= 100 && (
                <p className="text-xs text-primary mt-2 text-center font-medium">🎉 مبروك! تم تحقيق الهدف</p>
              )}
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => { setShowDeposit(true); setShowWithdraw(false); setShowGoal(false); }}
              className="py-3 rounded-xl bg-income/10 border border-income/30 text-income font-medium hover:bg-income/20 transition-colors flex items-center justify-center gap-2"
            >
              <ArrowDown className="w-5 h-5" />
              إيداع
            </button>
            <button
              onClick={() => { setShowWithdraw(true); setShowDeposit(false); setShowGoal(false); }}
              className="py-3 rounded-xl bg-expense/10 border border-expense/30 text-expense font-medium hover:bg-expense/20 transition-colors flex items-center justify-center gap-2"
              disabled={balance <= 0}
            >
              <ArrowUp className="w-5 h-5" />
              سحب
            </button>
            <button
              onClick={() => { setShowGoal(true); setShowDeposit(false); setShowWithdraw(false); setGoalAmount(String(currentGoalAmount)); setGoalName(currentGoalName); }}
              className="py-3 rounded-xl bg-primary/10 border border-primary/30 text-primary font-medium hover:bg-primary/20 transition-colors flex items-center justify-center gap-2"
            >
              <Target className="w-5 h-5" />
              هدف
            </button>
          </div>

          {/* Forms */}
          {showDeposit && (
            <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in border border-income/30">
              <h4 className="font-medium text-slate-800 flex items-center gap-2 text-income">
                <ArrowDown className="w-5 h-5" />
                إيداع في التحويش
              </h4>
              <input
                type="text"
                inputMode="decimal"
                value={depositAmount}
                onChange={e => setDepositAmount(e.target.value)}
                placeholder="المبلغ (ج.م)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
                autoFocus
              />
              {errors.deposit && <p className="text-xs text-expense">{errors.deposit}</p>}
              <input
                type="text"
                value={depositNote}
                onChange={e => setDepositNote(e.target.value)}
                placeholder="ملاحظة (اختياري: مثال: باقي مصروف الأسبوع)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleDeposit}
                  className="flex-1 py-3 rounded-xl bg-income text-white font-medium hover:bg-income/90 transition-colors"
                >
                  تأكيد الإيداع
                </button>
                <button
                  onClick={() => setShowDeposit(false)}
                  className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {showWithdraw && (
            <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in border border-expense/30">
              <h4 className="font-medium text-slate-800 flex items-center gap-2 text-expense">
                <ArrowUp className="w-5 h-5" />
                سحب من التحويش
              </h4>
              <p className="text-xs text-slate-500">المتاح: {showAmount ? formatEGP(balance) : maskAmount(balance)}</p>
              <input
                type="text"
                inputMode="decimal"
                value={withdrawAmount}
                onChange={e => setWithdrawAmount(e.target.value)}
                placeholder="المبلغ (ج.م)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
                autoFocus
              />
              {errors.withdraw && <p className="text-xs text-expense">{errors.withdraw}</p>}
              <input
                type="text"
                value={withdrawNote}
                onChange={e => setWithdrawNote(e.target.value)}
                placeholder="ملاحظة (اختياري: مثال: مصاريف طارئة)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleWithdraw}
                  className="flex-1 py-3 rounded-xl bg-expense text-white font-medium hover:bg-expense/90 transition-colors"
                >
                  تأكيد السحب
                </button>
                <button
                  onClick={() => setShowWithdraw(false)}
                  className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {showGoal && (
            <div className="bg-sand/30 rounded-xl p-4 space-y-3 animate-fade-in border border-primary/30">
              <h4 className="font-medium text-slate-800 flex items-center gap-2 text-primary">
                <Target className="w-5 h-5" />
                {currentGoalAmount > 0 ? 'تعديل الهدف' : 'تعيين هدف جديد'}
              </h4>
              <input
                type="text"
                inputMode="decimal"
                value={goalAmount}
                onChange={e => setGoalAmount(e.target.value)}
                placeholder="مبلغ الهدف (ج.م) - اترك فارغاً للإلغاء"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800 text-right text-lg"
                autoFocus
              />
              {errors.goal && <p className="text-xs text-expense">{errors.goal}</p>}
              <input
                type="text"
                value={goalName}
                onChange={e => setGoalName(e.target.value)}
                placeholder="اسم الهدف (مثال: جهاز، مصاريف مدارس، العيد)"
                className="w-full px-4 py-3 rounded-xl border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSetGoal}
                  className="flex-1 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors"
                >
                  حفظ الهدف
                </button>
                <button
                  onClick={currentGoalAmount > 0 ? handleClearGoal : () => setShowGoal(false)}
                  className="flex-1 py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
                >
                  {currentGoalAmount > 0 ? 'إلغاء الهدف' : 'إلغاء'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}