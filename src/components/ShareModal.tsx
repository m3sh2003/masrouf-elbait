import { useState } from 'react'
import { X, CheckCircle, Copy, Share2, MessageCircle, FileText, FileSpreadsheet } from 'lucide-react'
import { generateWhatsAppSummary, exportToPDF, exportToExcel } from '../utils/format'
import type { MonthlySummary } from '../types'
import { useTransactions } from '../hooks/useTransactions'
import { useSavingsVault, useSavingsTransactions } from '../hooks/useTransactions'

interface ShareModalProps {
  isOpen: boolean
  onClose: () => void
  summary: MonthlySummary
  monthLabel: string
  monthKey: string
}

export function ShareModal({ isOpen, onClose, summary, monthLabel, monthKey }: ShareModalProps) {
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)
  const [shareText] = useState(() => generateWhatsAppSummary(summary, monthLabel))
  
  // Fetch data for export
  const transactions = useTransactions(monthKey)
  const savingsVault = useSavingsVault()
  const savingsTransactions = useSavingsTransactions(monthKey)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
      const textarea = document.createElement('textarea')
      textarea.value = shareText
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `ملخص مصروف البيت - ${monthLabel}`,
          text: shareText,
        })
      } catch {
        // User cancelled
      }
    } else {
      handleCopy()
    }
  }

  const handleDownloadText = () => {
    const blob = new Blob([shareText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `masrouf-summary-${monthLabel.replace(' ', '-')}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleExportPDF = async () => {
    setExporting('pdf')
    try {
      await exportToPDF(summary, monthLabel, transactions, savingsVault || null)
    } catch (error) {
      console.error('PDF export failed:', error)
      alert('فشل تصدير PDF. تأكد من تثبيت المكتبات المطلوبة.')
    }
    setExporting(null)
  }

  const handleExportExcel = async () => {
    setExporting('excel')
    try {
      await exportToExcel(summary, monthLabel, transactions, savingsVault || null, savingsTransactions)
    } catch (error) {
      console.error('Excel export failed:', error)
      alert('فشل تصدير Excel. تأكد من تثبيت المكتبات المطلوبة.')
    }
    setExporting(null)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full bg-surface rounded-t-2xl shadow-xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Handle bar */}
        <div className="flex items-center justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 border-b border-sand">
          <h3 className="text-xl font-bold text-primary">مشاركة الملخص</h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-sand transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        <div className="p-5 space-y-4 pb-20">
          {/* Preview */}
          <div className="bg-sand/30 rounded-xl p-4 max-h-64 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-right text-sm font-mono text-slate-700 leading-relaxed">{shareText}</pre>
          </div>

          {/* Export Actions */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleShare}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Share2 className="w-5 h-5" />
                مشاركة
              </button>
              <button
                onClick={handleCopy}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {copied ? <CheckCircle className="w-5 h-5 text-income" /> : <Copy className="w-5 h-5" />}
                {copied ? 'تم النسخ!' : 'نسخ'}
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleDownloadText}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FileText className="w-5 h-5" />
                حفظ كنص
              </button>
              <button
                onClick={() => {
                  const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`
                  window.open(url, '_blank')
                }}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-green-500 text-white font-medium hover:bg-green-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <MessageCircle className="w-5 h-5" />
                واتساب
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-sand/50">
              <button
                onClick={handleExportPDF}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FileText className="w-5 h-5" />
                {exporting === 'pdf' ? 'جاري التصدير...' : 'تصدير PDF'}
              </button>
              <button
                onClick={handleExportExcel}
                disabled={exporting !== null}
                className="py-3.5 rounded-xl bg-green-600 text-white font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-5 h-5" />
                {exporting === 'excel' ? 'جاري التصدير...' : 'تصدير Excel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}