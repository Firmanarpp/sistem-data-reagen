// Kumpulan fungsi utilitas untuk format tanggal, status kadaluarsa, stok, dan permission
// Format tanggal ke format Indonesia
export function formatDate(date: string | null): string {
  if (!date) return 'N/A'
  return new Date(date).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// Cek status kadaluarsa reagen
export function getExpiryStatus(expiryDate: string | null): 'expired' | 'expiring' | 'valid' | 'none' {
  if (!expiryDate) return 'none'
  
  const now = new Date()
  const expiry = new Date(expiryDate)
  const threeMonthsLater = new Date(now.getTime() + (90 * 24 * 60 * 60 * 1000))
  
  if (expiry < now) return 'expired'
  if (expiry <= threeMonthsLater) return 'expiring'
  return 'valid'
}

import { DEFAULT_LOW_STOCK_THRESHOLDS } from './supabase'

// Tentukan level stok berdasarkan berat sediaan dan threshold
export function getStockLevel(
  stock: number,
  initialWeight?: number | null,
  unit?: string,
  type?: string | null,
  thresholds?: { min: number; max: number }[]
): 'low' | 'high' {
  const groups = thresholds ?? DEFAULT_LOW_STOCK_THRESHOLDS.groups

  // Coerce numeric inputs (Supabase may return numeric as string)
  const stockNum = Number(stock)
  const initialNum = initialWeight != null ? Number(initialWeight) : null

  // Jika tidak ada berat sediaan, infer kelompok berdasarkan nilai `stock`
  if (!initialNum) {
    // cari kelompok pertama dimana stock <= group.max
    for (let i = 0; i < groups.length; i++) {
      const gmax = Number(groups[i]?.max ?? Infinity)
      if (stockNum <= gmax) {
        const gmin = Number(groups[i]?.min ?? 0)
        return stockNum < gmin ? 'low' : 'high'
      }
    }
    // jika tidak masuk kelompok manapun, gunakan kelompok terakhir
    const last = groups[groups.length - 1]
    return stockNum < Number(last.min) ? 'low' : 'high'
  }

  // Normalisasi nilai berdasarkan satuan (terima variasi: g, kg, mg, mL, L)
  let normalizedWeight: number = Number(initialNum)
  const u = (unit || '').toLowerCase().trim()

  if (u === 'kg' || u === 'kilogram' || u === 'kilograms') {
    normalizedWeight = normalizedWeight * 1000
  } else if (u === 'g' || u === 'gram' || u === 'grams') {
    // already in grams
    normalizedWeight = normalizedWeight
  } else if (u === 'mg' || u === 'milligram' || u === 'milligrams') {
    // milligram -> gram
    normalizedWeight = normalizedWeight / 1000
  } else if (u === 'l' || u === 'liter' || u === 'litre' || u === 'liters' || u === 'litres') {
    // liters -> milliliter (thresholds use base unit consistent with grams/mL)
    normalizedWeight = normalizedWeight * 1000
  } else if (u === 'ml' || u === 'milliliter' || u === 'millilitre' || u === 'milliliters' || u === 'millilitres') {
    // already in mL
    normalizedWeight = normalizedWeight
  } else {
    // unknown unit: keep numeric value as-is
    normalizedWeight = Number(initialWeight)
  }

  // Tentukan kelompok berdasarkan berat menggunakan batas `max` dari setiap kelompok
  let idx = groups.length - 1
  for (let i = 0; i < groups.length; i++) {
    const bound = groups[i]?.max ?? Infinity
    if (normalizedWeight <= bound) {
      idx = i
      break
    }
  }

  const minStock = Number(groups[idx]?.min ?? groups[0].min)

  return stockNum < minStock ? 'low' : 'high'
}

// Utility untuk menggabungkan className
export function cn(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

import type { Profile } from '@/lib/supabase'

// Cek apakah user adalah admin utama
export function isAdmin(emailOrProfile: string | Profile | null | undefined): boolean {
  // Admin utama tetap hardcoded untuk keamanan
  const superAdminEmails = ['gmpsmg@gmail.com', 'projectfarmasi26@gmail.com']

  if (!emailOrProfile) return false

  // Jika yang diberikan adalah string (email)
  if (typeof emailOrProfile === 'string') {
    return superAdminEmails.includes(emailOrProfile)
  }

  // Jika diberikan object profile, cek flag is_super_admin dulu, lalu email hardcode
  try {
    // @ts-ignore - beberapa profil mungkin tidak memiliki field ini, safe check
    if ((emailOrProfile as any).is_super_admin) return true
  } catch (e) {}

  return superAdminEmails.includes((emailOrProfile as Profile).email || '')
}

// Cek apakah user punya permission tertentu
export function hasPermission(permissions: string[] | null | undefined, requiredPermission: string): boolean {
  return permissions?.includes(requiredPermission) || false
}

export type Permission = 
  | 'add_reagent'
  | 'edit_reagent'
  | 'delete_reagent'
  | 'manage_stock'
  | 'view_history'
  | 'view_dashboard'

export const PERMISSION_LABELS: Record<Permission, string> = {
  'add_reagent': 'Tambah Reagen',
  'edit_reagent': 'Edit Reagen',
  'delete_reagent': 'Hapus Reagen',
  'manage_stock': 'Kelola Stok',
  'view_history': 'Lihat Riwayat',
  'view_dashboard': 'Lihat Dashboard',
}