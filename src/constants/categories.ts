import { DEFAULT_CATEGORIES, PAYMENT_METHODS } from '../db/database'
import type { Category } from '../types'

// Category icons mapping for UI display (emoji fallback)
export const CATEGORY_ICONS: Record<string, string> = {
  'خضار وفاكهة': '🥬',
  'لحوم وفراخ وأسماك': '🍗',
  'بقالة وسوبر ماركت': '🛒',
  'عيش ومخبوزات': '🍞',
  'فواتير وإنترنت': '📱',
  'دروس ومصاريف الأولاد': '📚',
  'صحة وأدوية': '💊',
  'مواصلات ومشاوير': '🛺',
  'مستلزمات البيت والمنظفات': '🧽',
  'ملابس ومستلزمات شخصية': '👕',
  'طوارئ ونثريات': '🎁',
}

// Lucide icon names for categories (used in UI)
export const CATEGORY_LUCIDE_ICONS: Record<string, string> = {
  'خضار وفاكهة': 'Carrot',
  'لحوم وفراخ وأسماك': 'Drumstick',
  'بقالة وسوبر ماركت': 'ShoppingCart',
  'عيش ومخبوزات': 'Cookie',
  'فواتير وإنترنت': 'Wifi',
  'دروس ومصاريف الأولاد': 'BookOpen',
  'صحة وأدوية': 'Pill',
  'مواصلات ومشاوير': 'Car',
  'مستلزمات البيت والمنظفات': 'SprayCan',
  'ملابس ومستلزمات شخصية': 'Shirt',
  'طوارئ ونثريات': 'Gift',
}

export const INCOME_ICON = 'Wallet'
export const INCOME_COLOR = '#059669'

export function getCategoryIcon(categoryName: string): string {
  return CATEGORY_ICONS[categoryName] || '📦'
}

export function getCategoryLucideIcon(categoryName: string): string {
  return CATEGORY_LUCIDE_ICONS[categoryName] || 'Package'
}

export function getCategoryColor(categoryName: string): string {
  const cat = DEFAULT_CATEGORIES.find(c => c.name === categoryName)
  return cat?.color || '#6B7280'
}

export function getAllCategoriesWithDefaults(customCategories: Category[] = []): Category[] {
  return [...DEFAULT_CATEGORIES, ...customCategories].sort((a, b) => a.order - b.order)
}

export const PAYMENT_METHOD_OPTIONS = PAYMENT_METHODS

export const MONTH_NAMES_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
]

export const DAY_NAMES_AR = [
  'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'
]
