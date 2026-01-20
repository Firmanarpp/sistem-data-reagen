"use client"

import { useState, useEffect } from 'react'
import { supabase, getUserProfile, type Profile } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import { useRouter } from 'next/navigation'

export default function ProfilePage() {
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState('')
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    loadUser()
  }, [])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUserEmail(user?.email || '')
    if (user?.id) {
      const p = await getUserProfile(user.id)
      if (p) {
        setProfile(p)
        setUsername(p.username || '')
        setFullName(p.full_name || '')
      }
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function changePassword() {
    setMessage(null)
    if (!newPassword || newPassword.length < 6) {
      setMessage('Password minimal 6 karakter')
      return
    }
    if (newPassword !== confirm) {
      setMessage('Konfirmasi password tidak cocok')
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        console.error(error)
        setMessage('Gagal mengubah password: ' + error.message)
      } else {
        setMessage('Password berhasil diubah')
        setNewPassword('')
        setConfirm('')
      }
    } catch (err) {
      console.error(err)
      setMessage('Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  async function saveProfile() {
    setMessage(null)
    setSavingProfile(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user?.id) {
        setMessage('Tidak bisa menyimpan: user tidak ditemukan')
        return
      }

      const payload = {
        id: user.id,
        email: user.email,
        username: username || null,
        full_name: fullName || null
      }

      const { data, error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' }).select().single()
      if (error) {
        console.error('Error saving profile:', error)
        setMessage('Gagal menyimpan profil')
      } else {
        setProfile(data)
        setMessage('Profil disimpan')
      }
    } catch (err) {
      console.error(err)
      setMessage('Terjadi kesalahan saat menyimpan profil')
    } finally {
      setSavingProfile(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar userEmail={userEmail} onLogout={handleLogout} />
      <main className="max-w-md mx-auto py-8">
        <h2 className="text-2xl font-semibold mb-4">Profil</h2>

        <section className="mb-6">
          <h3 className="text-lg font-medium mb-2">Informasi Akun</h3>
          <div className="bg-white p-4 rounded-md border">
            <div className="mb-3">
              <label className="block text-sm text-gray-600">Email</label>
              <div className="mt-1 text-sm text-gray-800">{userEmail || profile?.email || '—'}</div>
            </div>

            <div className="mb-3">
              <label className="block text-sm text-gray-600">Nama Lengkap</label>
              <input value={fullName} onChange={(e)=>setFullName(e.target.value)} className="w-full px-3 py-2 border rounded-md" />
            </div>

            <div className="mb-3">
              <label className="block text-sm text-gray-600">Username</label>
              <input value={username} onChange={(e)=>setUsername(e.target.value)} className="w-full px-3 py-2 border rounded-md" />
            </div>

            <div className="mb-3">
              <label className="block text-sm text-gray-600">Permissions</label>
              <div className="mt-1 text-sm text-gray-700">{profile?.permissions?.join(', ') || '-'}</div>
            </div>

            <div className="mt-2">
              <button onClick={saveProfile} disabled={savingProfile} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md">
                {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
              </button>
              {message && <div className="text-sm text-gray-700 mt-2">{message}</div>}
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-lg font-medium mb-2">Ubah Kata Sandi</h3>
          <p className="text-sm text-gray-600 mb-4">Ubah kata sandi Anda di sini.</p>

          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Kata sandi baru</label>
              <input type="password" value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} className="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Konfirmasi kata sandi</label>
              <input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} className="w-full px-3 py-2 border rounded-md" />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button onClick={changePassword} disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded-md">
              {loading ? 'Memproses...' : 'Ubah Kata Sandi'}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
