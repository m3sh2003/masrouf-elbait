import { useState, useEffect } from 'react'
import { AlertTriangle, X, Download } from 'lucide-react'
import { getLastBackupDate, setLastBackupDate, exportData } from '../db/database'

interface BackupReminderProps {
  onClose: () => void
  onBackupComplete?: () => void
}

export function BackupReminder({ onBackupComplete }: BackupReminderProps) {
  const [lastBackup, setLastBackup] = useState<string | null>(null)
  const [showReminder, setShowReminder] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const checkBackup = async () => {
      const date = await getLastBackupDate()
      setLastBackup(date)
      
      if (!date) {
        setShowReminder(true)
        return
      }
      
      const lastBackupTime = new Date(date).getTime()
      const now = Date.now()
      const daysSinceBackup = (now - lastBackupTime) / (1000 * 60 * 60 * 24)
      
      if (daysSinceBackup >= 30) {
        setShowReminder(true)
      }
    }
    
    checkBackup()
  }, [])

  const handleBackup = async () => {
    setExporting(true)
    try {
      const data = await exportData()
      const blob = new Blob([data], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `masrouf-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      await setLastBackupDate(new Date().toISOString())
      setLastBackup(new Date().toISOString())
      setShowReminder(false)
      onBackupComplete?.()
    } catch (error) {
      console.error('Backup failed:', error)
      alert('فشل إنشاء النسخة الاحتياطية')
    }
    setExporting(false)
  }

  if (!showReminder) return null

  const daysAgo = lastBackup 
    ? Math.floor((Date.now() - new Date(lastBackup).getTime()) / (1000 * 60 * 60 * 24))
    : null

  return (
    <div className="fixed bottom-24 left-4 right-4 md:left-auto md:right-4 md:w-96 z-40 animate-slide-up">
      <div className="bg-surface rounded-2xl shadow-xl border border-amber-200 p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800">تذكير بالنسخة الاحتياطية</h4>
              <button
                onClick={() => setShowReminder(false)}
                className="p-1 rounded hover:bg-sand transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <p className="text-sm text-slate-600 mt-1">
              {lastBackup 
                ? `مرّ ${daysAgo} يوم منذ آخر نسخة احتياطية. يُنصح بأخذ نسخة احتياطية لحفظ بياناتك بأمان.`
                : 'لم يتم أخذ أي نسخة احتياطية بعد. احفظ بياناتك الآن لتجنب فقدانها.'
              }
            </p>
            
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleBackup}
                disabled={exporting}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'جاري الحفظ...' : 'حفظ نسخة JSON الآن'}
              </button>
              <button
                onClick={() => setShowReminder(false)}
                className="px-4 py-2.5 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
              >
                لاحقاً
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}