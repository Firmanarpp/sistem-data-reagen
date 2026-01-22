
// Halaman utama dashboard aplikasi PharmStock
'use client'

import { useState, useEffect } from 'react'
import { supabase, type Reagent } from '@/lib/supabase'
import { Package, AlertTriangle, TrendingUp, Activity, Search, Plus, History, LogOut, Menu, X } from 'lucide-react'
import ReagentCard from '@/components/ReagentCard'
import StatsCard from '@/components/StatsCard'
import FilterBar from '@/components/FilterBar'
import AddReagentModal from '@/components/AddReagentModal'
import Navbar from '@/components/Navbar'
import { getExpiryStatus, getStockLevel, isAdmin, hasPermission } from '@/lib/utils'
import { getAppSetting, DEFAULT_LOW_STOCK_THRESHOLDS } from '../lib/supabase'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

// Komponen utama untuk dashboard, menampilkan statistik dan daftar reagen
export default function DashboardPage() {
  const router = useRouter()
  const [reagents, setReagents] = useState<Reagent[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [expiryFilter, setExpiryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [userPermissions, setUserPermissions] = useState<string[]>([])
  const [thresholds, setThresholds] = useState(DEFAULT_LOW_STOCK_THRESHOLDS.groups)
  const [sortBy, setSortBy] = useState<'name' | 'usage'>('usage')

  // Load data reagen, user, dan setting saat komponen mount
  useEffect(() => {
    loadReagents()
    loadUser()
    loadSettings()
  }, [])

  // Mengambil setting aplikasi dari database (misal: threshold stok rendah)
  async function loadSettings() {
    try {
      const value = await getAppSetting('low_stock_thresholds')
      if (value && Array.isArray(value.groups)) setThresholds(value.groups)
    } catch (err) {
      console.error('Error loading settings:', err)
    }
  }

  // Mengambil data user dan permission dari Supabase
  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUserEmail(user?.email || '')
    if (user?.email) {
      // Ambil profile user untuk permissions
      const { data: profile } = await supabase
        .from('profiles')
        .select('permissions')
        .eq('email', user.email)
        .single()
      setUserPermissions(profile?.permissions || [])
    }
  }

  // Logout user dan redirect ke halaman login
  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  // Mengambil daftar reagen dari database dan mengurutkan sesuai pilihan
  async function loadReagents() {
    try {
      const { data, error } = await supabase
        .from('reagents')
        .select('*')
      
      if (error) throw error
      
      // Sort by usage trend (stock_out)
      const sorted = (data || []).sort((a, b) => {
        if (sortBy === 'usage') {
          return b.stock_out - a.stock_out // Higher usage first
        }
        return a.name.localeCompare(b.name)
      })
      
      setReagents(sorted)
    } catch (error) {
      console.error('Error loading reagents:', error)
    } finally {
      setLoading(false)
    }
  }

  // Filter reagen berdasarkan pencarian dan filter yang dipilih
  const filteredReagents = reagents.filter(reagent => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      if (
        !reagent.name.toLowerCase().includes(query) &&
        !(reagent.brand?.toLowerCase().includes(query)) &&
        !(reagent.batch_number?.toLowerCase().includes(query))
      ) return false
    }

    if (typeFilter && reagent.type !== typeFilter) return false

    if (expiryFilter) {
      const status = getExpiryStatus(reagent.expiry_date)
      if (expiryFilter !== status) return false
    }

    if (stockFilter) {
      const level = getStockLevel(reagent.stock, reagent.initial_weight, reagent.unit, reagent.type, thresholds)
      if (stockFilter !== level) return false
    }

    return true
  })

  // Statistik jumlah reagen, kadaluarsa, akan kadaluarsa, dan stok rendah
  const totalReagents = reagents.length
  const expiredCount = reagents.filter(r => getExpiryStatus(r.expiry_date) === 'expired').length
  const expiringCount = reagents.filter(r => getExpiryStatus(r.expiry_date) === 'expiring').length
  const lowStockCount = reagents.filter(r => getStockLevel(r.stock, r.initial_weight, r.unit, r.type, thresholds) === 'low').length

  return (
    <div className="min-h-screen">
      <Navbar 
        userEmail={userEmail}
        onLogout={handleLogout}
        onAddReagent={hasPermission(userPermissions, 'add_reagent') ? () => setShowAddModal(true) : undefined}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard title="Total Reagen" value={totalReagents} icon={<Package className="h-6 w-6" />} color="blue" />
          <StatsCard title="Stok Menipis" value={lowStockCount} icon={<TrendingUp className="h-6 w-6" />} color="orange" />
          <StatsCard title="Kadaluarsa" value={expiredCount} icon={<AlertTriangle className="h-6 w-6" />} color="red" />
          <StatsCard title="Akan Kadaluarsa" value={expiringCount} icon={<Activity className="h-6 w-6" />} color="yellow" />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Cari berdasarkan nama, merek, atau no. batch..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <FilterBar
              typeFilter={typeFilter}
              expiryFilter={expiryFilter}
              stockFilter={stockFilter}
              onTypeChange={setTypeFilter}
              onExpiryChange={setExpiryFilter}
              onStockChange={setStockFilter}
              onReset={() => {
                setTypeFilter('')
                setExpiryFilter('')
                setStockFilter('')
              }}
            />
          </div>
          
          {filteredReagents.length !== reagents.length && (
            <div className="mt-4 text-sm text-gray-600">
              Menampilkan <span className="font-semibold">{filteredReagents.length}</span> dari <span className="font-semibold">{reagents.length}</span> reagen
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Memuat reagen...</p>
          </div>
        ) : filteredReagents.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">Tidak ada reagen ditemukan</p>
            <p className="text-gray-500 text-sm mt-2">
              {reagents.length === 0 ? 'Tambahkan reagen pertama Anda untuk memulai' : 'Coba sesuaikan filter Anda'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReagents.map((reagent) => (
              <ReagentCard 
                key={reagent.id} 
                reagent={reagent} 
                onUpdate={loadReagents} 
                userEmail={userEmail}
                userPermissions={userPermissions}
                // pass thresholds so card shows low/high according to settings
                // @ts-ignore -- allow extra prop
                thresholds={thresholds}
              />
            ))}
          </div>
        )}
      </main>

      {showAddModal && (
        <AddReagentModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            loadReagents()
            setShowAddModal(false)
          }}
          userPermissions={userPermissions}
        />
      )}
    </div>
  )
}
