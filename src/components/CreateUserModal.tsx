
// Modal untuk membuat user baru (admin)
'use client'

import { useState } from 'react'
import { addProfileUser } from '../lib/supabase'
import { useEffect } from 'react'
import { X, UserPlus, Eye, EyeOff } from 'lucide-react'
import { PERMISSION_LABELS, type Permission } from '@/lib/utils'

interface CreateUserModalProps {
  onClose: () => void
  onSuccess: () => void
}


// Komponen modal form pembuatan user baru, hanya untuk admin
export default function CreateUserModal({ onClose, onSuccess }: CreateUserModalProps) {
  // Toast state
  const [showToast, setShowToast] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    full_name: '',
    permissions: ['view_dashboard', 'view_history'] as string[]
  })

  const allPermissions: Permission[] = [
    'view_dashboard',
    'add_reagent',
    'edit_reagent',
    'delete_reagent',
    'manage_stock',
    'view_history',
  ]

  // Toggle permission pada form user baru
  function togglePermission(permission: string) {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }))
  }

  // Submit form pembuatan user baru ke database
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!formData.email || !formData.password) {
      alert('Email dan password harus diisi!')
      return
    }

    setLoading(true)
    try {
      await addProfileUser(
        formData.email,
        formData.password,
        formData.username,
        formData.full_name,
        formData.permissions
      )
      setToastMsg('🎉 User baru berhasil dibuat! Selamat, user sudah bisa login dan menggunakan sistem sesuai hak aksesnya.')
      setShowToast(true)
      setTimeout(() => {
        setShowToast(false)
        onSuccess()
      }, 2500)
    } catch (error: any) {
      console.error('Error creating user:', error)
      alert(`Gagal membuat user: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Toast Notification pojok kanan bawah */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-blue-600 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-fade-in">
          <UserPlus className="w-5 h-5" />
          <span className="font-semibold">User baru berhasil dibuat!</span>
        </div>
      )}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <UserPlus className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Buat User Baru</h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="user@example.com"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-12"
                  placeholder="Min. 6 karakter"
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Gunakan kombinasi huruf, angka, dan simbol untuk keamanan
              </p>
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="username"
              />
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nama Lengkap"
              />
            </div>

            {/* Permissions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Permissions
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {allPermissions.map(permission => {
                  const hasPermission = formData.permissions.includes(permission)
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
                        onChange={() => togglePermission(permission)}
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

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Membuat...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    Buat User
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
