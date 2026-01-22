import { createClient } from '@supabase/supabase-js'

// Inisialisasi Supabase client dan tipe data utama aplikasi
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase environment variables are not set. Please configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Reagent = {
  id: string
  name: string
  type: 'Cair' | 'Padat' | 'Reagen Suhu 2-8°C' | null
  batch_number: string | null
  arrival_date: string | null
  expiry_date: string | null
  brand: string | null
  stock_in: number
  stock_out: number
  stock: number
  initial_weight: number | null
  unit: string
  created_at: string
  updated_at: string
}

export type Profile = {
  id: string
  email: string
  username: string | null
  full_name: string | null
  permissions: string[]
  created_at: string
  updated_at: string
}

export type Transaction = {
  id: string
  reagent_id: string | null
  reagent_name: string
  reagent_unit: string
  type: 'in' | 'out'
  amount: number
  old_stock: number
  new_stock: number
  notes: string | null
  user_email: string | null
  created_at: string
}

// User management functions for admin page (using profiles table)
// Mengambil seluruh profile user dari database
export async function fetchProfiles() {
    try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching profiles:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      
      // Return empty array instead of throwing
      return [];
    }
    
    console.log('Fetched profiles:', data?.length || 0, 'profiles');
    return data || [];
  } catch (err) {
    console.error('Exception in fetchProfiles:', err);
    return [];
  }
}

// Menambah user baru ke Supabase Auth dan tabel profiles
export async function addProfileUser(email: string, password: string, username: string, full_name: string, permissions: string[]) {
  // Step 1: Create user in Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        full_name
      }
    }
  });
  
  if (authError) {
    console.error('Auth signup error:', authError);
    throw new Error(`Failed to create user: ${authError.message}`);
  }
  
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error('User ID not found after signup');
  }

  // Step 2: Insert or update profile
  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, email, username, full_name, permissions },
      { onConflict: 'id' }
    )
    .select();
  
  if (error) {
    console.error('Profile insert error:', error);
    throw new Error(`Failed to create profile: ${error.message}`);
  }
  
  return data;
}

// Update permission user di tabel profiles
export async function updateProfilePermissions(id: string, permissions: string[]) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ permissions })
    .eq('id', id)
    .select();
  
  if (error) {
    console.error('Update permissions error:', error);
    throw new Error(`Failed to update permissions: ${error.message} (Code: ${error.code})`);
  }
  return data;
}

// Mengambil profile user berdasarkan userId
export async function getUserProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error) {
    // Jika profile tidak ditemukan (PGRST116), bukan error serius
    if (error.code === 'PGRST116') {
      console.log('Profile not found for user:', userId);
      return null;
    }
    console.error('Error fetching user profile:', error);
    return null;
  }
  return data;
}

// Memastikan profile user ada, jika belum maka dibuat otomatis
export async function ensureUserProfile(userId: string, email: string): Promise<Profile | null> {
  // Coba get profile dulu
  let profile = await getUserProfile(userId);
  
  // Jika tidak ada, buat otomatis
  if (!profile) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: email,
          permissions: ['view_dashboard', 'view_history']
        })
        .select()
        .single();
      
      if (error) {
        console.error('Error creating profile:', error);
        return null;
      }
      profile = data;
    } catch (err) {
      console.error('Error ensuring profile:', err);
      return null;
    }
  }
  
  return profile;
}

// Menghapus profile user dari tabel profiles
export async function deleteProfileUser(id: string) {
  // Delete from profiles (auth.users deletion should be handled separately)
  const { data, error } = await supabase.from('profiles').delete().eq('id', id);
  if (error) throw error;
  return data;
}

// App settings helpers (store JSON values in 'app_settings' table with columns: key, value)
// Mengambil setting aplikasi dari tabel app_settings
export async function getAppSetting(key: string): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', key)
      .single();

    if (error) {
      // Table may not exist or key missing
      console.warn('getAppSetting warning:', error.message || error);
      return null;
    }

    if (!data || !data.value) return null;
    return data.value;
  } catch (err) {
    console.error('Exception in getAppSetting:', err);
    return null;
  }
}

// Menambah atau update setting aplikasi di tabel app_settings
export async function upsertAppSetting(key: string, value: any) {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .upsert({ key, value }, { onConflict: 'key' })
      .select();

    if (error) {
      console.error('upsertAppSetting error:', error);
      throw error;
    }
    return data;
  } catch (err) {
    console.error('Exception in upsertAppSetting:', err);
    throw err;
  }
}

export const DEFAULT_LOW_STOCK_THRESHOLDS = {
  groups: [
    { min: 2, max: 4 },
    { min: 5, max: 9 },
    { min: 8, max: 19 },
    { min: 20, max: 39 },
    { min: 40, max: 74 },
    { min: 75, max: 149 },
    { min: 150, max: 1000 },
    { min: 1001, max: 2500 },
    { min: 2501, max: 4000 }
  ]
}