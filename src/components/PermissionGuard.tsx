
// Komponen context dan guard untuk permission user (RBAC)
'use client'

import { useState, useEffect, createContext, useContext } from 'react'
import { supabase, ensureUserProfile, type Profile } from '../lib/supabase'
import { isAdmin, hasPermission as checkPermission, type Permission } from '@/lib/utils'

interface PermissionContextType {
  profile: Profile | null
  loading: boolean
  hasPermission: (permission: Permission) => boolean
  isAdmin: boolean
}

const PermissionContext = createContext<PermissionContextType>({
  profile: null,
  loading: true,
  hasPermission: () => false,
  isAdmin: false,
})

// Provider context permission, mengambil profile user dan status admin
export function PermissionProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [userIsAdmin, setUserIsAdmin] = useState(false)

  useEffect(() => {
    loadUserProfile()
  }, [])

  // Mengambil profile user dari Supabase
  async function loadUserProfile() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setLoading(false)
        return
      }

      // Check if super admin
      const adminStatus = isAdmin(user.email)
      setUserIsAdmin(adminStatus)

      // Load or create user profile
      const userProfile = await ensureUserProfile(user.id, user.email || '')
      setProfile(userProfile)
      
      if (!userProfile) {
        console.warn('Could not load or create profile for user:', user.id)
      }
    } catch (error) {
      console.error('Error loading user profile:', error)
    } finally {
      setLoading(false)
    }
  }

  // Mengecek apakah user punya permission tertentu
  const hasPermission = (permission: Permission): boolean => {
    // Super admin has all permissions
    if (userIsAdmin) return true
    
    // Check if user has specific permission
    return checkPermission(profile?.permissions, permission)
  }

  return (
    <PermissionContext.Provider value={{ profile, loading, hasPermission, isAdmin: userIsAdmin }}>
      {children}
    </PermissionContext.Provider>
  )
}

// Hook untuk akses context permission
export function usePermissions() {
  return useContext(PermissionContext)
}

// Component to conditionally render based on permission
// Komponen guard untuk membatasi akses komponen berdasarkan permission
export function PermissionGuard({ 
  permission, 
  children,
  fallback = null 
}: { 
  permission: Permission
  children: React.ReactNode
  fallback?: React.ReactNode
}) {
  const { hasPermission, loading } = usePermissions()

  if (loading) {
    return null
  }

  if (!hasPermission(permission)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
