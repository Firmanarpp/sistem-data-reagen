'use client'

import { useState, useEffect } from 'react'
import { supabase, fetchProfiles, updateProfilePermissions, type Profile } from '@/lib/supabase'
import { isAdmin, PERMISSION_LABELS, type Permission } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { Users, Shield, ArrowLeft, Save, Check, UserPlus } from 'lucide-react'
import Navbar from '@/components/Navbar'
import CreateUserModal from '@/components/CreateUserModal'

export default function AdminPage() {
  const router = useRouter()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [editingPermissions, setEditingPermissions] = useState<Record<string, string[]>>({})
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    checkAdminAccess()
    loadProfiles()
  }, [])

  async function checkAdminAccess() {
    const { data: { user } } = await supabase.auth.getUser()
    const email = user?.email || ''
    setUserEmail(email)
    
    if (!isAdmin(email)) {
      router.push('/')
    }
  }

  async function loadProfiles() {
    try {
      const data = await fetchProfiles()
      setProfiles(data)
      
      // Initialize editing permissions
      const initial: Record<string, string[]> = {}
      data.forEach(profile => {
        initial[profile.id] = profile.permissions || []
      })
      setEditingPermissions(initial)
    } catch (error) {
      console.error('Error loading profiles:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  function togglePermission(userId: string, permission: string) {
    setEditingPermissions(prev => {
      const current = prev[userId] || []
      const updated = current.includes(permission)
        ? current.filter(p => p !== permission)
        : [...current, permission]
      return { ...prev, [userId]: updated }
    })
  }

  async function savePermissions(userId: string) {
    setSaving(userId)
    try {
      const permissions = editingPermissions[userId] || []
      const result = await updateProfilePermissions(userId, permissions)
      
      console.log('Update result:', result)
      
      // Update local state
      setProfiles(prev => prev.map(p => 
        p.id === userId ? { ...p, permissions } : p
      ))
      
      setTimeout(() => setSaving(null), 1000)
    } catch (error: any) {
      console.error('Error saving permissions:', error)
      const errorMsg = error?.message || 'Unknown error'
      alert(`Gagal menyimpan permission: ${errorMsg}`)
      setSaving(null)
    }
  }

  const allPermissions: Permission[] = [
    'view_dashboard',
    'add_reagent',
    'edit_reagent',
    'delete_reagent',
    'manage_stock',
    'view_history',
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Navbar userEmail={userEmail} onLogout={handleLogout} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/')}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Kembali ke Dashboard
          </button>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-3 rounded-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Manajemen Akses User</h1>
                <p className="text-gray-600 mt-1">Kelola permission untuk setiap anggota tim</p>
              </div>
            </div>
            
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition shadow-md"
            >
              <UserPlus className="w-5 h-5" />
              <span className="font-medium">Buat User Baru</span>
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total User</p>
                <p className="text-3xl font-bold text-gray-900">{profiles.length}</p>
              </div>
              <Users className="w-12 h-12 text-blue-600" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Permissions</p>
                <p className="text-3xl font-bold text-gray-900">{allPermissions.length}</p>
              </div>
              <Shield className="w-12 h-12 text-green-600" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Super Admin</p>
                <p className="text-sm font-semibold text-gray-900 truncate">{userEmail}</p>
              </div>
              <div className="bg-yellow-100 p-2 rounded-full">
                <Shield className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
          </div>
        </div>

        {/* User List */}
        <div className="space-y-4">
          {profiles.map((profile) => {
            const isSuperAdmin = isAdmin(profile.email)
            const currentPermissions = editingPermissions[profile.id] || []
            const hasChanges = JSON.stringify(currentPermissions.sort()) !== JSON.stringify((profile.permissions || []).sort())
            const isSaving = saving === profile.id

            return (
              <div key={profile.id} className="bg-white rounded-xl shadow-md overflow-hidden">
                <div className="p-6">
                  {/* User Info */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-blue-500 to-purple-600 w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl">
                        {profile.full_name?.charAt(0).toUpperCase() || profile.email.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                          {profile.full_name || 'No Name'}
                          {isSuperAdmin && (
                            <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                              Super Admin
                            </span>
                          )}
                        </h3>
                        <p className="text-gray-600 text-sm">{profile.email}</p>
                        <p className="text-gray-400 text-xs mt-1">
                          ID: {profile.username || profile.id.slice(0, 8)}
                        </p>
                      </div>
                    </div>

                    {!isSuperAdmin && hasChanges && (
                      <button
                        onClick={() => savePermissions(profile.id)}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSaving ? (
                          <>
                            <Check className="w-4 h-4" />
                            Tersimpan
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            Simpan
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Permissions */}
                  {isSuperAdmin ? (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-yellow-800 text-sm font-medium">
                        🔐 Super Admin memiliki akses penuh ke semua fitur
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-3">Permissions:</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {allPermissions.map(permission => {
                          const hasPermission = currentPermissions.includes(permission)
                          return (
                            <label
                              key={permission}
                              className={`
                                flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition
                                ${hasPermission 
                                  ? 'border-blue-600 bg-blue-50' 
                                  : 'border-gray-200 hover:border-gray-300'
                                }
                              `}
                            >
                              <input
                                type="checkbox"
                                checked={hasPermission}
                                onChange={() => togglePermission(profile.id, permission)}
                                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                              />
                              <span className={`text-sm font-medium ${hasPermission ? 'text-blue-900' : 'text-gray-700'}`}>
                                {PERMISSION_LABELS[permission as Permission]}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {profiles.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Belum ada user</h3>
            <p className="text-gray-600">User yang terdaftar akan muncul di sini</p>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            loadProfiles()
            setShowCreateModal(false)
          }}
        />
      )}
    </div>
  )
}
