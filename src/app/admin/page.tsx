'use client'

import { useState, useEffect, Fragment } from 'react'
import { supabase, fetchProfiles, updateProfilePermissions, type Profile } from '@/lib/supabase'
import { isAdmin, PERMISSION_LABELS, type Permission } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { Users, Shield, ArrowLeft, Save, Check, UserPlus } from 'lucide-react'
import { Dialog, Transition } from '@headlessui/react'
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
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTitle, setConfirmTitle] = useState('')
  const [confirmMessage, setConfirmMessage] = useState('')
  const [confirmAction, setConfirmAction] = useState<'make'|'revoke'|'delete'|null>(null)
  const [confirmTarget, setConfirmTarget] = useState<{id: string, email?: string} | null>(null)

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

  async function makeSuperAdmin(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_super_admin: true, permissions: allPermissions })
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      loadProfiles()
    } catch (err) {
      console.error('Error making super admin:', err)
      alert('Gagal menjadikan Super Admin')
    }
  }

  async function revokeSuperAdmin(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_super_admin: false })
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error
      loadProfiles()
    } catch (err) {
      console.error('Error revoking super admin:', err)
      alert('Gagal mencabut Super Admin')
    }
  }

  async function deleteUserAccount(userId: string, email?: string) {
    try {
      const res = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      })
      const json = await res.json()
      if (!res.ok) {
        console.error('Delete API error', json)
        alert('Gagal menghapus user: ' + (json.error || res.statusText))
        return
      }
      loadProfiles()
    } catch (err) {
      console.error('Error calling delete API:', err)
      alert('Gagal menghapus user')
    }
  }

  function showConfirm(action: 'make'|'revoke'|'delete', id: string, email?: string) {
    if (action === 'make') {
      setConfirmTitle('Jadikan Super Admin?')
      setConfirmMessage(`Jadikan akun ${email ?? ''} Super Admin?`)
    } else if (action === 'revoke') {
      setConfirmTitle('Cabut Super Admin?')
      setConfirmMessage(`Cabut status Super Admin dari akun ${email ?? ''}?`)
    } else {
      setConfirmTitle('Hapus User?')
      setConfirmMessage(`Hapus akun ${email ?? ''}? Ini akan menghapus akun dari authentication dan profil.`)
    }
    setConfirmAction(action)
    setConfirmTarget({ id, email })
    setConfirmOpen(true)
  }

  async function handleConfirm() {
    if (!confirmAction || !confirmTarget) return setConfirmOpen(false)
    const { id } = confirmTarget
    setConfirmOpen(false)
    if (confirmAction === 'make') return makeSuperAdmin(id)
    if (confirmAction === 'revoke') return revokeSuperAdmin(id)
    if (confirmAction === 'delete') return deleteUserAccount(id, confirmTarget.email)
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
            const isSuperAdmin = isAdmin(profile)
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
                        <p className="text-gray-400 text-xs mt-1">ID: {profile.username || profile.id.slice(0, 8)}</p>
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
                      <p className="text-yellow-800 text-sm font-medium">🔐 Super Admin memiliki akses penuh ke semua fitur</p>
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
                              className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition ${hasPermission ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
                            >
                              <input type="checkbox" checked={hasPermission} onChange={() => togglePermission(profile.id, permission)} className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500" />
                              <span className={`text-sm font-medium ${hasPermission ? 'text-blue-900' : 'text-gray-700'}`}>{PERMISSION_LABELS[permission as Permission]}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t">
                  {/* Super admin actions */}
                      {!isSuperAdmin && (
                        <button onClick={() => showConfirm('make', profile.id, profile.email)} className="mr-2 bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded-md">Jadikan Super Admin</button>
                      )}
                      {isSuperAdmin && profile.email !== userEmail && (
                        <button onClick={() => showConfirm('revoke', profile.id, profile.email)} className="mr-2 bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-md">Cabut Super Admin</button>
                      )}

                  {/* Delete user (prevent deleting super admin or current user) */}
                      {profile.email !== userEmail && !isSuperAdmin && (
                        <button onClick={() => showConfirm('delete', profile.id, profile.email)} className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md">Hapus User</button>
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
      {/* Confirm Modal (Headless UI) */}
      <Transition appear show={confirmOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setConfirmOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-200"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-150"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title as="h3" className="text-lg font-semibold leading-6 text-gray-900">
                    {confirmTitle}
                  </Dialog.Title>
                  <div className="mt-2">
                    <p className="text-sm text-gray-600">{confirmMessage}</p>
                  </div>

                  <div className="mt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      className="px-4 py-2 rounded-md border"
                      onClick={() => setConfirmOpen(false)}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-700"
                      onClick={handleConfirm}
                    >
                      Konfirmasi
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  )
}
