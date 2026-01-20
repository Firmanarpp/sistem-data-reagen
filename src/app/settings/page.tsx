"use client"

import { useEffect, useState } from 'react'
import { getAppSetting, upsertAppSetting, DEFAULT_LOW_STOCK_THRESHOLDS, supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import { useRouter } from 'next/navigation'

type Threshold = { min: number; max: number }

export default function SettingsPage() {
  const [thresholds, setThresholds] = useState<Threshold[]>(DEFAULT_LOW_STOCK_THRESHOLDS.groups)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState('')
  const router = useRouter()

  useEffect(() => {
    loadUser()
  }, [])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUserEmail(user?.email || '')
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  useEffect(() => {
    async function load() {
      const value = await getAppSetting('low_stock_thresholds')
      if (value && Array.isArray(value.groups)) {
        const defaultGroups = DEFAULT_LOW_STOCK_THRESHOLDS.groups
        const merged = defaultGroups.map((d, idx) => {
          const g = value.groups[idx]
          if (g && typeof g === 'object') {
            return {
              min: Number(g.min) || d.min,
              max: Number(g.max) || d.max,
            }
          }
          return d
        })
        setThresholds(merged)
      }
    }
    load()
  }, [])

  function updateIndex(i: number, field: 'min' | 'max', v: string) {
    const num = parseInt(v || '0', 10)
    setThresholds(prev => prev.map((t, idx) => idx === i ? { ...t, [field]: isNaN(num) ? 0 : num } : t))
  }

  async function save() {
    setLoading(true)
    setMessage(null)
    try {
      await upsertAppSetting('low_stock_thresholds', { groups: thresholds })
      setMessage('Pengaturan disimpan')
    } catch (err) {
      console.error(err)
      setMessage('Gagal menyimpan pengaturan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar userEmail={userEmail} onLogout={handleLogout} />
      <main className="max-w-3xl mx-auto py-8">
        <h2 className="text-2xl font-semibold mb-4">Pengaturan Low Stock</h2>
        <p className="text-sm text-gray-600 mb-6">Atur batas minimum dan maksimum untuk tiap kategori berat.</p>

        <div className="flex gap-3 items-center font-medium text-sm mb-2">
          <div className="w-40">Kelompok</div>
          <div className="w-32 text-center">Low Stock</div>
          <div className="w-6" />
          <div className="w-32 text-center">Max Stock</div>
        </div>

        <div className="space-y-3">
          {thresholds.map((t, i) => (
            <div key={i} className="flex gap-3 items-center">
              <div className="w-40">Kelompok {i + 1}</div>
              <input
                type="number"
                value={t.min}
                onChange={(e) => updateIndex(i, 'min', e.target.value)}
                className="px-3 py-2 border rounded-md w-32"
                min={0}
              />
              <span className="text-sm text-gray-500">—</span>
              <input
                type="number"
                value={t.max}
                onChange={(e) => updateIndex(i, 'max', e.target.value)}
                className="px-3 py-2 border rounded-md w-32"
                min={0}
              />
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button onClick={save} disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded-md">
            {loading ? 'Menyimpan...' : 'Simpan'}
          </button>
          {message && <div className="text-sm text-gray-700">{message}</div>}
        </div>
      </main>
    </div>
  )
}
