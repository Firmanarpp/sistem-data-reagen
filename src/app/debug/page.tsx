'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { usePermissions } from '@/components/PermissionGuard'

export default function DebugPage() {
  const { profile, loading, hasPermission, isAdmin } = usePermissions()
  const [testResults, setTestResults] = useState<any>({})

  useEffect(() => {
    runTests()
  }, [])

  async function runTests() {
    const results: any = {}

    // Test 1: Get current user
    const { data: { user } } = await supabase.auth.getUser()
    results.user = user

    // Test 2: Get profile directly
    if (user) {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      
      results.profileQuery = {
        data: profileData,
        error: profileError
      }

      // Test 3: Try to update own profile
      const { data: updateData, error: updateError } = await supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', user.id)
        .select()

      results.updateTest = {
        data: updateData,
        error: updateError
      }

      // Test 4: Check RLS policies
      const { data: policies, error: policiesError } = await supabase
        .rpc('pg_policies')
        .select('*')

      results.policies = {
        data: policies,
        error: policiesError
      }
    }

    setTestResults(results)
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Debug Permissions</h1>

        {/* Profile Info */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Profile from Context</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(profile, null, 2)}
          </pre>
          <div className="mt-4">
            <p><strong>Is Admin:</strong> {isAdmin ? 'Yes' : 'No'}</p>
            <p><strong>Has add_reagent:</strong> {hasPermission('add_reagent') ? 'Yes' : 'No'}</p>
            <p><strong>Has manage_stock:</strong> {hasPermission('manage_stock') ? 'Yes' : 'No'}</p>
            <p><strong>Has edit_reagent:</strong> {hasPermission('edit_reagent') ? 'Yes' : 'No'}</p>
          </div>
        </div>

        {/* Current User */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Current User (auth.getUser)</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(testResults.user, null, 2)}
          </pre>
        </div>

        {/* Profile Query Result */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Profile Query Result</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(testResults.profileQuery, null, 2)}
          </pre>
        </div>

        {/* Update Test */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Update Test Result</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(testResults.updateTest, null, 2)}
          </pre>
        </div>

        {/* Refresh Button */}
        <button
          onClick={runTests}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
        >
          Refresh Tests
        </button>
      </div>
    </div>
  )
}
