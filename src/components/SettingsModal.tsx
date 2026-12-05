import { useState, useRef, useEffect } from 'react'
import { X, Download, Upload, RotateCcw, Trash2, ToggleLeft, AlertTriangle, CheckCircle, FileJson, Tag, Edit2, Smartphone, Monitor, Download as DownloadIcon } from 'lucide-react'
import { exportData, importData, clearMonthData, addCategory, updateCategory, deleteCategory } from '../db/database'
import { getAllCategoriesWithDefaults } from '../constants/categories'
import type { Category } from '../types'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  currentMonthKey: string
  carryOverEnabled: boolean
  onCarryOverToggle: (enabled: boolean) => void
  categories: Category[]
}

export function SettingsModal({ 
  isOpen, 
  onClose, 
  currentMonthKey, 
  carryOverEnabled, 
  onCarryOverToggle,
  categories 
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'backup' | 'categories' | 'month' | 'app'>('backup')
  const [importJson, setImportJson] = useState('')
  const [importError, setImportError] = useState('')
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryIcon, setNewCategoryIcon] = useState('📦')
  const [newCategoryColor, setNewCategoryColor] = useState('#6B7280')
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // PWA Install Prompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setIsInstallable(true)
    }
    
    const handleAppInstalled = () => {
      setDeferredPrompt(null)
      setIsInstallable(false)
    }
    
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener)
    window.addEventListener('appinstalled', handleAppInstalled)
    
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const handleInstallApp = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setIsInstallable(false)
    }
  }

  const handleExport = async () => {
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
  }

  const handleImport = async () => {
    if (!importJson.trim()) {
      setImportError('يرجى لصق بيانات JSON أولاً')
      return
    }
    try {
      setImportError('')
      await importData(importJson)
      setImportJson('')
      onClose()
      alert('تم استيراد البيانات بنجاح ✓')
    } catch (e) {
      setImportError('فشل الاستيراد: تأكد من صحة ملف JSON')
    }
  }

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      setImportJson(event.target?.result as string)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return
    await addCategory({
      name: newCategoryName.trim(),
      icon: newCategoryIcon,
      color: newCategoryColor,
      isDefault: false,
      order: Date.now(),
    })
    setNewCategoryName('')
    setNewCategoryIcon('📦')
    setNewCategoryColor('#6B7280')
  }

  const handleUpdateCategory = async () => {
    if (!editingCategory || !editingCategory.id) return
    await updateCategory(editingCategory.id, {
      name: newCategoryName.trim(),
      icon: newCategoryIcon,
      color: newCategoryColor,
    })
    setEditingCategory(null)
    setNewCategoryName('')
    setNewCategoryIcon('📦')
    setNewCategoryColor('#6B7280')
  }

  const handleDeleteCategory = async (id: number) => {
    if (window.confirm('هل تريد حذف هذه الفئة؟')) {
      await deleteCategory(id)
    }
  }

  const handleEditCategory = (cat: Category) => {
    setEditingCategory(cat)
    setNewCategoryName(cat.name)
    setNewCategoryIcon(cat.icon)
    setNewCategoryColor(cat.color)
  }

  const handleResetMonth = async () => {
    if (window.confirm('سيتم حذف جميع مصاريف ومبالغ هذا الشهر. هل أنت متأكد؟')) {
      await clearMonthData(currentMonthKey)
      setShowResetConfirm(false)
      onClose()
      alert('تم مسح بيانات الشهر ✓')
    }
  }

  const allCategories = getAllCategoriesWithDefaults(categories)
  const customCategories = allCategories.filter(c => !c.isDefault)
  const defaultCategories = allCategories.filter(c => c.isDefault)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full bg-surface rounded-t-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Handle bar */}
        <div className="flex items-center justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 border-b border-sand">
          <h3 className="text-xl font-bold text-primary">الإعدادات والنسخ الاحتياطي</h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-sand transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-sand px-4 overflow-x-auto">
          {[
            { id: 'backup', label: 'نسخ احتياطي', icon: FileJson },
            { id: 'categories', label: 'الفئات', icon: Tag },
            { id: 'month', label: 'الشهر الحالي', icon: RotateCcw },
            { id: 'app', label: 'التطبيق', icon: Smartphone },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 py-3 px-3 text-sm font-medium transition-colors relative whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-primary'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
          <div 
            className="absolute bottom-0 h-0.5 rounded transition-all duration-200 bg-primary"
            style={{
              width: `${100 / 4}%`,
              left: `${['backup', 'categories', 'month', 'app'].indexOf(activeTab) * (100 / 4)}%`,
            }}
          />
        </div>

        <div className="p-5 space-y-5 pb-20">
          {/* Backup Tab */}
          {activeTab === 'backup' && (
            <div className="space-y-5">
              {/* Carry Over Toggle */}
              <div className="bg-sand/30 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800">ترحيل الرصيد المتبقي</p>
                    <p className="text-sm text-slate-500 mt-0.5">إضافة المتبقي من الشهر السابق لرصيد الشهر الحالي تلقائياً</p>
                  </div>
                  <button
                    onClick={() => onCarryOverToggle(!carryOverEnabled)}
                    className={`relative w-14 h-8 rounded-full transition-all duration-200 flex items-center p-1 ${
                      carryOverEnabled ? 'bg-primary' : 'bg-sand'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
                      carryOverEnabled ? 'translate-x-full' : 'translate-x-0'
                    }`}>
                      {carryOverEnabled ? <CheckCircle className="w-5 h-5 text-primary mx-auto" /> : <ToggleLeft className="w-5 h-5 text-slate-400 mx-auto" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* Export */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  تصدير نسخة احتياطية
                </h4>
                <p className="text-sm text-slate-500">احفظ نسخة JSON كاملة من جميع بياناتك (المعاملات، الفئات، الإعدادات، التحويش، الالتزامات)</p>
                <button
                  onClick={handleExport}
                  className="w-full py-3 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  إنشاء وتحميل النسخة الاحتياطية
                </button>
              </div>

              {/* Import */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  استيراد نسخة احتياطية
                </h4>
                <p className="text-sm text-slate-500">استعد بياناتك من ملف JSON سابق</p>
                <div className="space-y-2">
                  <textarea
                    value={importJson}
                    onChange={e => { setImportJson(e.target.value); setImportError('') }}
                    placeholder='الصق بيانات JSON هنا...'
                    rows={4}
                    className="w-full px-3 py-2 rounded-lg border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-sm font-mono"
                  />
                  <div className="flex gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".json"
                      onChange={handleFileImport}
                      className="hidden"
                      id="file-import"
                    />
                    <label htmlFor="file-import" className="flex-1 py-2.5 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors flex items-center justify-center gap-2 cursor-pointer">
                      <Upload className="w-5 h-5" />
                      أو اختر ملف
                    </label>
                    <button
                      onClick={handleImport}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors flex items-center justify-center gap-2"
                      disabled={!importJson.trim()}
                    >
                      <RotateCcw className="w-5 h-5" />
                      استيراد
                    </button>
                  </div>
                  {importError && <p className="text-xs text-expense">{importError}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              {/* Add New Category */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <Tag className="w-5 h-5" />
                  إضافة فئة مخصصة
                </h4>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    placeholder="اسم الفئة (مثال: مصاريف السيارة)"
                    className="w-full px-3 py-2.5 rounded-lg border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-slate-800"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">أيقونة (إيموجي)</label>
                      <input
                        type="text"
                        value={newCategoryIcon}
                        onChange={e => setNewCategoryIcon(e.target.value || '📦')}
                        placeholder="📦"
                        maxLength={2}
                        className="w-full px-3 py-2.5 rounded-lg border border-sand/50 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white text-center text-2xl"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">اللون</label>
                      <input
                        type="color"
                        value={newCategoryColor}
                        onChange={e => setNewCategoryColor(e.target.value)}
                        className="w-full h-10 rounded-lg border border-sand/50 cursor-pointer"
                      />
                    </div>
                  </div>
                  <button
                    onClick={editingCategory ? handleUpdateCategory : handleAddCategory}
                    className="w-full py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary-dark transition-colors flex items-center justify-center gap-2"
                    disabled={!newCategoryName.trim()}
                  >
                    {editingCategory ? (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        تحديث الفئة
                      </>
                    ) : (
                      <>
                        <Tag className="w-5 h-5" />
                        إضافة الفئة
                      </>
                    )}
                  </button>
                  {editingCategory && (
                    <button
                      onClick={() => setEditingCategory(null)}
                      className="text-sm text-slate-500 hover:underline"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>
              </div>

              {/* Default Categories */}
              <div>
                <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-primary" />
                  الفئات الافتراضية ({defaultCategories.length})
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {defaultCategories.map(cat => (
                    <div
                      key={cat.name}
                      className="bg-sand/30 rounded-xl p-3 flex items-center gap-3"
                      style={{ borderRight: `3px solid ${cat.color}` }}
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: `${cat.color}20`, color: cat.color }}>
                        {cat.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 truncate">{cat.name}</p>
                        <p className="text-xs text-slate-500">افتراضية - لا يمكن حذفها</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Categories */}
              {customCategories.length > 0 && (
                <div>
                  <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                    <Tag className="w-5 h-5" style={{ color: '#8B5CF6' }} />
                    فئاتك المخصصة ({customCategories.length})
                  </h4>
                  <div className="space-y-2">
                    {customCategories.map(cat => (
                      <div
                        key={cat.id}
                        className="bg-sand/30 rounded-xl p-3 flex items-center gap-3"
                        style={{ borderRight: `3px solid ${cat.color}` }}
                      >
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: `${cat.color}20`, color: cat.color }}>
                          {cat.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-800 truncate">{cat.name}</p>
                          <p className="text-xs text-slate-500">مخصصة</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditCategory(cat)}
                            className="p-2 rounded-lg hover:bg-white transition-colors"
                          >
                            <Edit2 className="w-4 h-4 text-slate-500" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat.id!)}
                            className="p-2 rounded-lg hover:bg-white transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-expense" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {customCategories.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  <Tag className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>لا توجد فئات مخصصة بعد</p>
                </div>
              )}
            </div>
          )}

          {/* Month Tab */}
          {activeTab === 'month' && (
            <div className="space-y-5">
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <RotateCcw className="w-5 h-5" />
                  إدارة الشهر الحالي
                </h4>
                <p className="text-sm text-slate-500">مسح جميع بيانات الشهر الحالي والبدء من جديد</p>
                <button
                  onClick={() => setShowResetConfirm(true)}
                  className="w-full py-3 rounded-xl bg-expense/10 border border-expense/30 text-expense font-medium hover:bg-expense/20 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  مسح بيانات هذا الشهر
                </button>
              </div>

              {showResetConfirm && (
                <div className="bg-expense/10 border border-expense/30 rounded-xl p-4 space-y-3 animate-fade-in">
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg">
                    <AlertTriangle className="w-6 h-6 text-expense flex-shrink-0" />
                    <div>
                      <p className="font-bold text-expense">تحذير: إجراء لا يمكن التراجع عنه</p>
                      <p className="text-sm text-slate-600 mt-0.5">سيتم حذف جميع المصاريف والمبالغ المستلمة لهذا الشهر بشكل دائم</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleResetMonth}
                      className="flex-1 py-2.5 rounded-xl bg-expense text-white font-medium hover:bg-expense/90 transition-colors"
                    >
                      نعم، امسح كل شيء
                    </button>
                    <button
                      onClick={() => setShowResetConfirm(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white border border-sand/50 font-medium text-slate-700 hover:bg-sand/50 transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* App Tab */}
          {activeTab === 'app' && (
            <div className="space-y-5">
              {/* PWA Install */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <Smartphone className="w-5 h-5" />
                  تثبيت التطبيق
                </h4>
                <p className="text-sm text-slate-500">ثبّت التطبيق على هاتفك ليعمل كتطبيق مستقل دون متصفح، مع إمكانية العمل أوفلاين والتنبيهات</p>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-sand/50">
                  <Monitor className="w-8 h-8 text-primary flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">تطبيق ويب تقدمي (PWA)</p>
                    <p className="text-sm text-slate-500">يعمل أوفلاين 100% - لا يحتاج إنترنت بعد التحميل الأول</p>
                  </div>
                  {isInstallable ? (
                    <button
                      onClick={handleInstallApp}
                      className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-primary-dark transition-colors flex items-center gap-2"
                    >
                      <DownloadIcon className="w-4 h-4" />
                      تثبيت الآن
                    </button>
                  ) : (
                    <span className="px-4 py-2 rounded-lg bg-green-100 text-green-700 text-sm font-medium flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      مثبت بالفعل
                    </span>
                  )}
                </div>
              </div>

              {/* App Info */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <FileJson className="w-5 h-5" />
                  معلومات التطبيق
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>الإصدار</span>
                    <span className="font-mono text-primary">1.0.0</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>قاعدة البيانات</span>
                    <span className="font-mono text-primary">IndexedDB (Dexie.js)</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>الخط</span>
                    <span className="font-mono text-primary">Cairo (مخزن أوفلاين)</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>المنطقة الزمنية</span>
                    <span className="font-mono text-primary">أfrica/Cairo (مصر)</span>
                  </div>
                </div>
              </div>

              {/* Features */}
              <div className="bg-sand/30 rounded-xl p-4 space-y-3">
                <h4 className="font-medium text-slate-800 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-income" />
                  المميزات المتاحة
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>تتبع المصاريف والدخل</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>صندوق التحويش/الادخار</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>الالتزامات الثابتة</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>ملاحظات سريعة ذكية</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>عين الخصوصية (إخفاء المبالغ)</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>تصدير PDF و Excel</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>نسخة احتياطية JSON</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>مشاركة واتساب</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>عمل أوفلاين 100%</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-white/50 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-income flex-shrink-0" />
                    <span>تطبيق أندرويد (APK)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Type for BeforeInstallPromptEvent
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}